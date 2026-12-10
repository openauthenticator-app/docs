import * as fs from 'fs'
import dot from 'dot-object'
import { addServerHandler, createResolver, defineNuxtModule, useLogger } from '@nuxt/kit'
import * as yaml from 'yaml'
import { storageKey } from './common.ts'
import path from 'path'
import { Octokit } from '@octokit/core'
import { TextWriter, Uint8ArrayReader, ZipReader } from '@zip.js/zip.js'

/**
 * Represents a language.
 */
interface Language {
  code: string
  name: string
}

export interface LanguageWithData extends Language {
  progress: number
  files: string[]
}

/**
 * Options for this module.
 *
 * @interface
 */
export interface ModuleOptions {
  github: {
    username: string
    repository: string
  }
  pubspecPath: string
  libI18nPath: string
  destinationDirectory: string
  primaryLanguage: string
  languages: Language[]
}

/**
 * The module name.
 */
const name = 'get-info-from-github'

/**
 * The logger instance.
 */
const logger = useLogger(name)

/**
 * Nuxt module for downloading the website content.
 */
export default defineNuxtModule<ModuleOptions>({
  meta: {
    name,
    version: '0.0.1',
    compatibility: { nuxt: '^4.0.0' },
    configKey: 'getInfoFromGithub',
  },
  defaults: {
    github: {
      username: 'Skyost',
      repository: 'OpenAuthenticator',
    },
    pubspecPath: 'pubspec.yaml',
    libI18nPath: 'lib/i18n/',
    destinationDirectory: '_app',
    primaryLanguage: 'en',
    languages: [
      {
        code: 'en',
        name: 'English',
      },
      {
        code: 'fr',
        name: 'Français',
      },
      {
        code: 'es',
        name: 'Español',
      },
      {
        code: 'pt',
        name: 'Portuguese',
      },
      {
        code: 'de',
        name: 'German',
      },
      {
        code: 'it',
        name: 'Italiano',
      },
      {
        code: 'pl',
        name: 'Polski',
      },
      {
        code: 'ru',
        name: 'Русский',
      },
      {
        code: 'el',
        name: 'Ελληνικά',
      },
      {
        code: 'ar',
        name: 'العربية',
      },
      {
        code: 'zh',
        name: '中文',
      },
    ],
  },
  setup: async (options, nuxt) => {
    const resolver = createResolver(import.meta.url)
    const rootDir = nuxt.options.rootDir
    const moduleDir = resolver.resolve(rootDir, 'node_modules', `.${name}`)
    logger.info('Downloading application repository...')
    const octokit = new Octokit()
    const response = await octokit.request('GET /repos/{owner}/{repo}/zipball/{ref}', {
      owner: options.github.username,
      repo: options.github.repository,
      ref: 'main',
    })
    fs.mkdirSync(moduleDir, { recursive: true })
    // Each Nuxt instance serves its own generated files, including during concurrent builds.
    const destinationDir = fs.mkdtempSync(path.join(moduleDir, 'assets-'))
    nuxt.hook('close', () => fs.rmSync(destinationDir, { recursive: true, force: true }))
    const pubspecText = await readAppArchive(new Uint8Array(response.data as ArrayBuffer), options, destinationDir)
    const pubspec = yaml.parse(pubspecText)
    let version = pubspec['version']
    if (version.includes('+')) {
      version = version.substring(0, version.indexOf('+'))
    }
    fs.writeFileSync(resolver.resolve(destinationDir, 'version.json'), JSON.stringify({ version: version }), 'utf8')
    logger.success(`Success : ${version} !`)
    logger.info('Extracting application languages...')
    const languagesFile = resolver.resolve(destinationDir, `languages.json`)
    const languages: Record<string, Language> = {}
    for (const language of options.languages) {
      languages[language.code] = language
    }
    const primaryLanguageDir = resolver.resolve(destinationDir, options.primaryLanguage)
    const primaryLanguageFiles: Record<string, object> = {}
    let totalKeys = 0
    for (const subFileName of fs.readdirSync(primaryLanguageDir)) {
      const subFile = resolver.resolve(primaryLanguageDir, subFileName)
      const data = dot.dot(JSON.parse(fs.readFileSync(subFile, 'utf8')))
      primaryLanguageFiles[subFileName] = data
      totalKeys += Object.keys(data).length
    }
    const languagesFileContent: Record<string, LanguageWithData> = {}
    for (const subFileName of fs.readdirSync(destinationDir)) {
      const languageDir = resolver.resolve(destinationDir, subFileName)
      if (!fs.lstatSync(languageDir).isDirectory()) {
        continue
      }
      let translatedKeys = 0
      const files = fs.readdirSync(languageDir)
      for (const file of files) {
        const subFile = resolver.resolve(languageDir, file)
        const primaryLanguageFile = primaryLanguageFiles[file]
        const translatedData = dot.dot(JSON.parse(fs.readFileSync(subFile, 'utf8')))
        if (primaryLanguageFile) {
          for (const key in primaryLanguageFile) {
            if (key in translatedData) {
              translatedKeys++
            }
          }
        }
      }
      languagesFileContent[subFileName] = {
        ...languages[subFileName]!,
        progress: translatedKeys / totalKeys,
        files: files,
      }
      logger.info(`Found ${subFileName}.`)
    }
    for (const language of options.languages) {
      if (!(language.code in languagesFileContent)) {
        languagesFileContent[language.code] = {
          ...language,
          progress: 0,
          files: [],
        }
        logger.info(`${language.code} not found.`)
      }
    }
    fs.writeFileSync(languagesFile, JSON.stringify(languagesFileContent), 'utf8')
    logger.success(`Done.`)
    // logger.info('Extracting docs languages...')
    // const languages = await import(resolver.resolve(rootDir, options.docsI18nPath))
    // for (const language in languages) {
    //   fs.writeFileSync(resolver.resolve(destinationDir, language, 'docs.json'), JSON.stringify(languages[language]), 'utf8')
    //   logger.info(`Found ${language}.`)
    // }
    // logger.success(`Done.`)
    logger.info('Registering module directory and routes...')
    nuxt.options.nitro.publicAssets = nuxt.options.nitro.publicAssets || []
    nuxt.options.nitro.publicAssets.push({
      baseURL: `/${options.destinationDirectory}/`,
      dir: destinationDir,
      fallthrough: true,
    })
    nuxt.options.nitro.serverAssets = nuxt.options.nitro.serverAssets || []
    nuxt.options.nitro.serverAssets.push({
      baseName: storageKey,
      dir: destinationDir,
    })
    addServerHandler({
      route: `/${options.destinationDirectory}/`,
      handler: resolver.resolve(`./runtime/server/handler.ts`),
    })
    addServerHandler({
      route: `/${options.destinationDirectory}/:file`,
      handler: resolver.resolve(`./runtime/server/handler.ts`),
    })
    addServerHandler({
      route: `/${options.destinationDirectory}/:directory/:file`,
      handler: resolver.resolve(`./runtime/server/handler.ts`),
    })
    logger.success(`Done.`)
  },
})

/**
 * Reads the app archive.
 *
 * @param data The archive data.
 * @param options The read options.
 * @param destinationDir The extraction directory.
 */
async function readAppArchive(
  data: Uint8Array,
  options: Pick<ModuleOptions, 'pubspecPath' | 'libI18nPath'>,
  destinationDir: string,
) {
  const reader = new ZipReader(new Uint8ArrayReader(data), { strictness: 'strict', checkCrc32: true })
  try {
    const entries = await reader.getEntries()
    // GitHub wraps every path in a directory named for the repository and commit.
    const root = entries[0]?.filename.split('/')[0]
    if (!root) {
      throw new Error('The GitHub archive is empty.')
    }
    const pubspecPath = path.posix.join(root, options.pubspecPath)
    const pubspec = entries.find(entry => entry.filename === pubspecPath)
    if (!pubspec || pubspec.directory || pubspec.symlink) {
      throw new Error(`Missing regular file in the GitHub archive : ${options.pubspecPath}.`)
    }
    const translationsPrefix = path.posix.join(root, options.libI18nPath, '/')
    for (const entry of entries) {
      if (!entry.filename.startsWith(translationsPrefix)) {
        continue
      }
      // Only locale directories and their JSON files are published by the site.
      const relativePath = entry.filename.slice(translationsPrefix.length)
      const match = /^([a-z][\w-]*)\/([^/\\:]+\.json)?$/i.exec(relativePath)
      if (!match) {
        continue
      }
      if (entry.symlink) {
        throw new Error(`Unexpected symbolic link in translations : ${relativePath}.`)
      }
      const languageDir = path.join(destinationDir, match[1]!)
      fs.mkdirSync(languageDir, { recursive: true })
      const filename = match[2]
      if (!entry.directory && filename) {
        const content = new Uint8Array(await entry.arrayBuffer())
        fs.writeFileSync(path.join(languageDir, filename), content, { flag: 'wx' })
      }
    }
    return await pubspec.getData(new TextWriter())
  }
  finally {
    await reader.close()
  }
}
