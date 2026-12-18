/**
 * Network fixer tool for the all-in-one Marvis plugin.
 *
 * Encapsulates the real-world repair routines (Tencent risk-control, Chrome
 * proxy, Antigravity proxy + region patch, proxy-node restart, DNS) into one
 * `marvis_fix` model tool. Runs host-side PowerShell via Node child_process.
 */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { defineTool } from '@deepseek-ai/dsh-tools'

const execFileP = promisify(execFile)
const HERE = dirname(fileURLToPath(import.meta.url))
const SCRIPTS = join(HERE, '..', 'fixer-scripts')

const TARGETS = [
  'status',
  'tencent_direct',
  'chrome_proxy',
  'antigravity_proxy',
  'antigravity_repatch',
  'proxy_restart',
  'dns_flush',
]

async function runScript(file, args) {
  const runner = process.platform === 'win32' ? 'powershell.exe' : 'pwsh'
  try {
    const { stdout, stderr } = await execFileP(
      runner,
      ['-NoProfile', '-NonInteractive', '-NoLogo', '-ExecutionPolicy', 'Bypass', '-File', join(SCRIPTS, file), ...args],
      { timeout: 150000, windowsHide: true, encoding: 'utf8' },
    )
    return { ok: true, stdout: stdout || '', stderr: stderr || '', code: 0 }
  } catch (error) {
    return {
      ok: false,
      stdout: error.stdout || '',
      stderr: error.stderr || String(error.message || error),
      code: typeof error.code === 'number' ? error.code : 1,
    }
  }
}

async function executeFix(args) {
  const target = args.target
  const port = Number.isInteger(args.proxy_port) ? args.proxy_port : 7890
  if (!TARGETS.includes(target)) {
    return { ok: false, error: `unknown target ${target}`, targets: TARGETS }
  }
  if (process.platform !== 'win32') {
    return {
      ok: false,
      platform: process.platform,
      error: 'marvis_fix requires Windows (WinINET registry, PowerShell, taskkill). No changes were made.',
      targets: TARGETS,
    }
  }
  const result = await runScript(`${target}.ps1`, [String(port), args.antigravity_exe || ''])
  const lines = (result.stdout || '').trim().split('\n').filter(Boolean)
  let status = null
  if (lines.length) { try { status = JSON.parse(lines[lines.length - 1]) } catch { /* noop */ } }
  return { ok: result.ok, exitCode: result.code, status, stdout: result.stdout, stderr: result.stderr }
}

/** Build the tool definition. Registered by index.js via ctx.tools.register. */
export function buildFixerTool() {
  return defineTool({
    name: 'marvis_fix',
    description:
      'Fix Windows network/proxy problems around the Marvis model provider: Tencent risk-control, ' +
      'Chrome Google search hangs, Antigravity login/region blocks and TLS timeouts. ' +
      'Each target is idempotent and only touches system proxy, DNS cache, launched apps, or the ' +
      'Antigravity region patch. Windows host required.',
    parameters: {
      target: {
        type: 'string',
        required: true,
        enum: TARGETS,
        description:
          "'status' - report system proxy, env proxy, DNS, proxy-core state. " +
          "'tencent_direct' - disable WinINET proxy + clear proxy env vars so Tencent apps avoid IP risk-control. " +
          "'chrome_proxy' - relaunch Chrome with --proxy-server to fix Google search hangs. " +
          "'antigravity_proxy' - relaunch Antigravity with proxy injected only into its own process. " +
          "'antigravity_repatch' - re-apply the region-check bypass patch if a client update stripped it. " +
          "'proxy_restart' - restart the Clash-family proxy core to re-select a fast node. " +
          "'dns_flush' - flush the DNS resolver cache.",
      },
      proxy_port: { type: 'integer', description: 'Proxy mixed port. Defaults to 7890.' },
      antigravity_exe: { type: 'string', description: 'Absolute path to Antigravity.exe (optional).' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: true,
        properties: {
          ok: { type: 'boolean' },
          exitCode: { type: 'number' },
          status: { type: 'object', additionalProperties: true },
          error: { type: 'string' },
          stdout: { type: 'string' },
          stderr: { type: 'string' },
        },
      },
      render: (_args, value) => {
        let text
        try { text = JSON.stringify(value) } catch { text = String(value) }
        return [{ type: 'text', text }]
      },
    },
    async execute(args, exec) {
      exec.signal?.throwIfAborted?.()
      const value = await executeFix(args)
      exec.signal?.throwIfAborted?.()
      return value
    },
    isConcurrencySafe: () => false,
  })
}
