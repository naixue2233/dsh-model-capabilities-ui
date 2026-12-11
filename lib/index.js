/**
 * 宿主半边：零逻辑。
 *
 * 存在的唯一理由：让这个包成为 cordis 树上的一行，客户端 bundle 才会被
 * dsh-client-modules 扫到并编进 window.__DSH_BOOT__。apply() 不抛错、不声明服务、
 * 不写日志噪音 —— 出问题时该看的是浏览器控制台，不是这里。
 */
export function apply() {}

export default { apply };
