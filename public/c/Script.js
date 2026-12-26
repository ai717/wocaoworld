function main(config) {
  const proxies = config.proxies || [];
  if (!proxies.length) return config;

  // 1. 过滤垃圾节点与高倍率节点（参考 lazy_script 增强过滤）
  const keep = proxies.filter((p) => {
    const n = p.name || "";
    // 过滤广告、到期、流量、群组提示类节点
    if (/(官网|到期|剩余|流量|通知|群组|电报群|重置|过期|订阅)/i.test(n)) return false;
    // 过滤大于 2 倍率的高倍率节点（支持 3x, 3.0x, 10倍 等多种写法）
    const m = /(?:([0-9]+(?:\.[0-9]+)?)\s*[xX倍]|(?:[xX✕✖⨉倍率]\s*([0-9]+(?:\.[0-9]+)?)))/i.exec(n);
    if (m) {
      const mult = parseFloat(m[1] || m[2] || "1.0");
      if (mult > 2.0) return false;
    }
    return true;
  });

  const names = keep.map((p) => p.name);
  if (!names.length) return config;
 
  // 2. 地区智能识别匹配（支持港/日/美/新/台/韩/英/德）
  const pick = (re) => names.filter((n) => re.test(n));
  const hk = pick(/(香港|HK|Hong\s?Kong|🇭🇰)/i);
  const jp = pick(/(日本|JP|Japan|东京|大阪|🇯🇵)/i);
  const us = pick(/(美国|美國|US|USA|United\s?States|硅谷|洛杉矶|圣何塞|🇺🇸)/i);
  const sg = pick(/(新加坡|SG|Singapore|🇸🇬)/i);
  const tw = pick(/(台湾|台灣|TW|Taiwan|🇹🇼)/i);
  const kr = pick(/(韩国|韓國|KR|Korea|首尔|🇰🇷)/i);
  const gb = pick(/(英国|英國|UK|United\s?Kingdom|Great\s?Britain|伦敦|🇬🇧)/i);
  const de = pick(/(德国|德國|DE|Germany|法兰克福|🇩🇪)/i);

  const uniq = (arr) => arr.filter((n, i) => arr.indexOf(n) === i);
  const autoPool = uniq([].concat(hk, jp, us, sg, tw, kr, gb, de));
  const pool = autoPool.length ? autoPool : names;
  const aiList = uniq([].concat(us, jp, names));

  const G = "🚀 节点选择";
  const AUTO = "♻️ 自动选择";
  const RELAY = "🔀 中转分组";
  const RESIDENTIAL = "🏠 住宅IP";
  const AI = "🤖 AI";
  const TG = "✈️ Telegram";
  const MEDIA = "🌍 国外媒体";
  const APPLE = "🍎 苹果服务";
  const CN = "🎯 国内直连";
  const HK = "🇭🇰 香港";

  // 专属精细分流组（参考 lazy_script）
  const YOUTUBE = "📹 YouTube";
  const NETFLIX = "🎬 Netflix";
  const TIKTOK = "📱 TikTok";
  const SPOTIFY = "🎵 Spotify";
  const GOOGLE = "🔍 谷歌服务";
  const MS = "Ⓜ️ 微软服务";

  // 策略组通用配置（引入 lazy 懒测速、超时保护、防抖动）
  const groupBaseOption = {
    interval: 300,
    timeout: 3000,
    lazy: true,
    "max-failed-times": 3,
  };

  const iconBase = "https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/";

  // 3. SOCKS5 落地节点（链式代理：前置中转分组 + 纽约静态家宽 SOCKS5 落地）
  const nyResidentialProxy = {
    name: "🇺🇸 纽约静态家宽-落地",
    type: "socks5",
    server: "205.186.120.144",
    port: 50101, // 实际 SOCKS5 端口
    username: "evergreen333", // 实际 SOCKS5 用户名
    password: "7A7wgjoC99", // 实际 SOCKS5 密码
    udp: true,
    "dialer-proxy": RELAY, // 前置代理：通过 "🔀 中转分组" 策略组中转
  };

  // Notte Proxy Gateway HTTPS 住宅代理（API Key 直连模式，强制 443 TLS）
  // 如需指定加州城市，可将 username 改为 "city-los.angeles_sticky-clash1" 或 "city-san.jose_sticky-clash1"（以 Notte 实际支持为准）
  const notteProxy = {
    name: "🏠 Notte-美国住宅",
    type: "http",
    server: "proxy.notte.cc",
    port: 443,
    username: "country-us_sticky-clash1", // 默认美国粘性 IP
    password: "sk-notte-org-0f5ff0a715ba44b89dc9ccdfca3fa21fc620aea2e70845b99419d1cd5cfe64a0", // 【请替换】填入你的 Notte API Key
    tls: true,
    sni: "proxy.notte.cc",
    "dialer-proxy": RELAY, // 前置代理：通过 "🔀 中转分组" 策略组中转
  };

  // 第二个 Notte 住宅代理：指定加州洛杉矶（已实测 city-los.angeles 出口有效）
  const notteLAProxy = {
    name: "🏠 Notte-洛杉矶住宅",
    type: "http",
    server: "proxy.notte.cc",
    port: 443,
    username: "city-los.angeles_sticky-la2", // 洛杉矶粘性住宅 IP（sticky-la1 原出口已掉线，切换为 la2）
    password: "sk-notte-org-a0a8360f23f54059ab12b5a392e7a00addead555b908485b9ac295ee60ee6ac3", // 如需使用第二个 Notte 账号的 API Key，直接替换此处
    tls: true,
    sni: "proxy.notte.cc",
    "dialer-proxy": RELAY, // 前置代理：通过 "🔀 中转分组" 策略组中转
  };

  // 第三个 Notte 住宅代理：指定日本东京
  const notteTokyoProxy = {
    name: "🏠 Notte-东京住宅",
    type: "http",
    server: "proxy.notte.cc",
    port: 443,
    username: "city-tokyo_sticky-tokyo1", // 日本东京粘性住宅 IP
    password: "sk-notte-org-1dab919ce8074f93b1dda2a1aa2292eec3d08e52901f4657932fbbefd04d6442",
    tls: true,
    sni: "proxy.notte.cc",
    "dialer-proxy": RELAY, // 前置代理：通过 "🔀 中转分组" 策略组中转
  };

  // 第四个 Notte 住宅代理：指定加州旧金山
  const notteSFProxy = {
    name: "🏠 Notte-旧金山住宅",
    type: "http",
    server: "proxy.notte.cc",
    port: 443,
    username: "city-san.francisco_sticky-sf1", // 旧金山粘性住宅 IP
    password: "sk-notte-org-17c68e96078b44c897536cf59818cf1ea315b4df88aa4c9b95160f84d3d1c380",
    tls: true,
    sni: "proxy.notte.cc",
    "dialer-proxy": RELAY, // 前置代理：通过 "🔀 中转分组" 策略组中转
  };

  const residentialNames = [nyResidentialProxy.name, notteProxy.name, notteLAProxy.name, notteTokyoProxy.name, notteSFProxy.name];
  const relayProxies = uniq([].concat(us, jp, names));

  // 4. 核心策略组列表（全量注入精美高清图标）
  const groups = [
    {
      ...groupBaseOption,
      name: G,
      type: "select",
      proxies: [AUTO, "DIRECT"].concat(names),
      icon: iconBase + "Proxy.png",
    },
    {
      ...groupBaseOption,
      name: AUTO,
      type: "url-test",
      proxies: pool,
      url: "https://www.gstatic.com/generate_204",
      tolerance: 50,
      icon: iconBase + "Auto.png",
    },
    {
      ...groupBaseOption,
      name: AI,
      type: "select",
      proxies: [RESIDENTIAL].concat(
        residentialNames,
        aiList.filter((n) => !residentialNames.includes(n))
      ),
      icon: iconBase + "ChatGPT.png",
    },
    {
      ...groupBaseOption,
      name: RESIDENTIAL,
      type: "select",
      proxies: residentialNames,
      url: "https://www.gstatic.com/generate_204",
      icon: iconBase + "Static.png",
    },
    {
      ...groupBaseOption,
      name: RELAY,
      type: "select",
      proxies: relayProxies,
      icon: iconBase + "Server.png",
    },
    {
      ...groupBaseOption,
      name: YOUTUBE,
      type: "select",
      proxies: [G, AUTO, "DIRECT"].concat(residentialNames),
      url: "https://www.youtube.com/s/desktop/494dd881/img/favicon.ico",
      icon: iconBase + "YouTube.png",
    },
    {
      ...groupBaseOption,
      name: NETFLIX,
      type: "select",
      proxies: [G, AUTO, "DIRECT"].concat(residentialNames),
      url: "https://api.fast.com/netflix/speedtest/v2?https=true",
      icon: iconBase + "Netflix.png",
    },
    {
      ...groupBaseOption,
      name: TIKTOK,
      type: "select",
      proxies: residentialNames.concat([G, AUTO, "DIRECT"]),
      url: "https://www.tiktok.com/",
      icon: iconBase + "TikTok.png",
    },
    {
      ...groupBaseOption,
      name: SPOTIFY,
      type: "select",
      proxies: [G, AUTO, "DIRECT"].concat(residentialNames),
      url: "http://spclient.wg.spotify.com/signup/public/v1/account",
      icon: iconBase + "Spotify.png",
    },
    {
      ...groupBaseOption,
      name: GOOGLE,
      type: "select",
      proxies: [G, AUTO, "DIRECT"].concat(residentialNames),
      url: "http://www.google.com/generate_204",
      icon: iconBase + "Google_Search.png",
    },
    {
      ...groupBaseOption,
      name: MS,
      type: "select",
      proxies: ["DIRECT", G, AUTO],
      url: "http://www.msftconnecttest.com/connecttest.txt",
      icon: iconBase + "Microsoft.png",
    },
    {
      ...groupBaseOption,
      name: TG,
      type: "select",
      proxies: [G, AUTO, "DIRECT"],
      icon: iconBase + "Telegram.png",
    },
    {
      ...groupBaseOption,
      name: MEDIA,
      type: "select",
      proxies: [G, AUTO, "DIRECT"],
      icon: iconBase + "Streaming!CN.png",
    },
    {
      ...groupBaseOption,
      name: APPLE,
      type: "select",
      proxies: ["DIRECT", G],
      icon: iconBase + "Apple_2.png",
    },
    {
      ...groupBaseOption,
      name: CN,
      type: "select",
      proxies: ["DIRECT", G, AUTO],
      icon: iconBase + "Direct.png",
    },
  ];

  // 5. 动态按需追加地区策略组
  const addRegion = (name, list, iconName) => {
    if (!list.length) return;
    const regionProxies = [G, AUTO].concat(
      list,
      name === "🇺🇸 美国" ? residentialNames : []
    );
    groups.push({
      ...groupBaseOption,
      name,
      type: "select",
      proxies: regionProxies,
      icon: iconBase + iconName,
    });
    [TG, MEDIA, YOUTUBE, NETFLIX, TIKTOK, SPOTIFY, GOOGLE, MS].forEach((gName) => {
      const g = groups.find((item) => item.name === gName);
      if (g) g.proxies.push(name);
    });
  };
  addRegion("🇭🇰 香港", hk, "Hong_Kong.png");
  addRegion("🇯🇵 日本", jp, "Japan.png");
  addRegion("🇺🇸 美国", us, "United_States.png");
  addRegion("🇸🇬 新加坡", sg, "Singapore.png");
  addRegion("🇹🇼 台湾", tw, "China.png");
  addRegion("🇰🇷 韩国", kr, "Korea.png");
  addRegion("🇬🇧 英国", gb, "United_Kingdom.png");
  addRegion("🇩🇪 德国", de, "Germany.png");

  // 6. 收纳未归类地区节点为「🌐 其他节点」，避免遗漏
  const categorizedNodes = new Set([].concat(hk, jp, us, sg, tw, kr, gb, de));
  const otherNodes = names.filter((n) => !categorizedNodes.has(n));
  if (otherNodes.length > 0) {
    groups.push({
      ...groupBaseOption,
      name: "🌐 其他节点",
      type: "select",
      proxies: otherNodes,
      icon: iconBase + "World_Map.png",
    });
  }

  // 写入代理列表与策略组
  config.proxies = keep
    .filter((p) => !residentialNames.includes(p.name))
    .concat([nyResidentialProxy, notteProxy, notteLAProxy, notteTokyoProxy, notteSFProxy]);
  config["proxy-groups"] = groups;

  // 7. Mihomo 核心性能与网络调优（参考 lazy_script）
  config["mode"] = "rule";
  config["tcp-concurrent"] = true; // TCP 并发连接，加快握手
  config["unified-delay"] = true; // 统一延迟计算（剔除握手偏差）
  config["keep-alive-interval"] = 1800; // 长连接保活，减少重连与电量消耗
  config["find-process-mode"] = "strict"; // 严格进程匹配
  config["geodata-mode"] = true;
  config["geodata-loader"] = "memconservative"; // 节省内存模式
  config["geo-auto-update"] = true; // 自动更新 geo 规则文件
  config["geo-update-interval"] = 24;

  config.profile = Object.assign({}, config.profile || {}, {
    "store-selected": true,
    "store-fake-ip": true,
  });

  // 内置 NTP 时间同步校准
  config.ntp = {
    enable: true,
    "write-to-system": false,
    server: "cn.ntp.org.cn",
  };

  // 8. 域名嗅探调优（参考 lazy_script：force-dns-mapping + parse-pure-ip）
  config.sniffer = {
    enable: true,
    "force-dns-mapping": true,
    "parse-pure-ip": true,
    "override-destination": false,
    sniff: {
      HTTP: { ports: [80, 8080, "8000-9000"] },
      TLS: { ports: [443, 8443] },
      QUIC: { ports: [443, 8443] },
    },
    "skip-domain": ["+.apple.com", "Mijia Cloud", "+.oray.com"],
  };

  // 9. DNS 性能与策略增强
  config.dns = {
    enable: true,
    ipv6: false,
    "prefer-h3": true,
    "use-hosts": true,
    "use-system-hosts": true,
    "respect-rules": true,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "default-nameserver": ["223.5.5.5", "1.1.1.1"],
    nameserver: ["https://dns.alidns.com/dns-query", "https://1.1.1.1/dns-query"],
    fallback: ["https://1.1.1.1/dns-query", "tls://8.8.8.8"],
    "fallback-filter": { geoip: true, "geoip-code": "CN" },
    "proxy-server-nameserver": ["https://dns.alidns.com/dns-query", "223.5.5.5"],
    "nameserver-policy": {
      "geosite:cn": ["https://dns.alidns.com/dns-query"],
      "geosite:private": "system",
    },
    "fake-ip-filter": [
      "*.lan",
      "*.local",
      "geosite:cn",
      "geosite:private",
      "+.weixin.qq.com",
      "+.wechat.com",
      "+.msftconnecttest.com",
      "+.msftncsi.com",
      "time.*.com",
      "ntp.*.com",
    ],
  };

  // 10. 规则集（Loyalsoldier 完整集 + MetaCubeX AI 扩展兜底集）
  config["rule-providers"] = {
    ai_geosite: {
      type: "http", behavior: "domain", format: "mrs", interval: 86400,
      url: "https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/category-ai-!cn.mrs",
      path: "./ruleset/MetaCubeX/category-ai-!cn.mrs",
    },
    gs_reject: {
      type: "http", behavior: "domain", interval: 86400,
      url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/reject.txt",
      path: "./ruleset/gs_reject.yaml",
    },
    gs_private: {
      type: "http", behavior: "domain", interval: 86400,
      url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/private.txt",
      path: "./ruleset/gs_private.yaml",
    },
    gs_apple: {
      type: "http", behavior: "domain", interval: 86400,
      url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/apple.txt",
      path: "./ruleset/gs_apple.yaml",
    },
    gs_proxy: {
      type: "http", behavior: "domain", interval: 86400,
      url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/proxy.txt",
      path: "./ruleset/gs_proxy.yaml",
    },
    gs_direct: {
      type: "http", behavior: "domain", interval: 86400,
      url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/direct.txt",
      path: "./ruleset/gs_direct.yaml",
    },
    gs_cncidr: {
      type: "http", behavior: "ipcidr", interval: 86400,
      url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/cncidr.txt",
      path: "./ruleset/gs_cncidr.yaml",
    },
    gs_lancidr: {
      type: "http", behavior: "ipcidr", interval: 86400,
      url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/lancidr.txt",
      path: "./ruleset/gs_lancidr.yaml",
    },
    gs_telegramcidr: {
      type: "http", behavior: "ipcidr", interval: 86400,
      url: "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/telegramcidr.txt",
      path: "./ruleset/gs_telegramcidr.yaml",
    },
  };

  // 11. 分流规则体系（保持现有规则全量生效与严格优先级）
  config.rules = [
    // 屏蔽 QUIC (UDP 443)，解决 YouTube 缓加载及网页 UDP 丢包卡顿，强制回落更平稳的 TCP/TLS
    "AND,((NETWORK,UDP),(DST-PORT,443)),REJECT",
    // 立即拒绝公网 IPv6（2000::/3），避免 TUN 模式下无有效 IPv6 路由时反复报 bind6 错误并拖慢微信/国内直连
    "IP-CIDR6,2000::/3,REJECT,no-resolve",
    // Windows 微信客户端进程直连（放在 IPv6 拦截之后，确保 mmtls 长连接收消息秒回且不被嗅探/代理干扰）
    "PROCESS-NAME,WeChat.exe,DIRECT",
    "PROCESS-NAME,Weixin.exe,DIRECT",
    // Microsoft Store 直连（置于 gs_reject 之前，防止商店初始化接口或 NCSI 被拦截）
    "PROCESS-NAME,WinStore.App.exe,DIRECT",

    "DOMAIN-SUFFIX,ipinfo.io," + AI,
    "DOMAIN-SUFFIX,ip2location.com," + AI,
    "DOMAIN-SUFFIX,dedirock.com," + AI,
    "DOMAIN-SUFFIX,adsterra.com,🌍 国外媒体",
    "RULE-SET,gs_private,DIRECT",

    // Route the video site page/challenge through the media proxy group.
    "DOMAIN-SUFFIX,ncat21.com," + MEDIA,

    // ===== 🤖 AI & 相关核心生态（置于 gs_reject 之前，防止鉴权/CDN/遥测被误拦截） =====
    // Google AI
    "DOMAIN-SUFFIX,gemini.google.com," + AI,
    "DOMAIN-SUFFIX,gemini.com," + AI,
    "DOMAIN-SUFFIX,aistudio.google.com," + AI,
    "DOMAIN-SUFFIX,makersuite.google.com," + AI,
    "DOMAIN-SUFFIX,antigravity.google.com," + AI,
    "DOMAIN-SUFFIX,deepmind.google," + AI,
    "DOMAIN-SUFFIX,notebooklm.google," + AI,
    "DOMAIN-SUFFIX,notebooklm.google.com," + AI,
    "DOMAIN-SUFFIX,labs.google," + AI,
    "DOMAIN-SUFFIX,google.com," + AI,
    "DOMAIN-SUFFIX,googleapis.com," + AI,
    "DOMAIN-SUFFIX,googleusercontent.com," + AI,
    "DOMAIN-SUFFIX,gstatic.com," + AI,

    // OpenAI / ChatGPT
    "DOMAIN-SUFFIX,openai.com," + AI,
    "DOMAIN-SUFFIX,chatgpt.com," + AI,
    "DOMAIN-SUFFIX,chat.com," + AI,
    "DOMAIN-SUFFIX,oaistatic.com," + AI,
    "DOMAIN-SUFFIX,oaiusercontent.com," + AI,

    // Anthropic Claude
    "DOMAIN-SUFFIX,anthropic.com," + AI,
    "DOMAIN-SUFFIX,claude.ai," + AI,
    "DOMAIN-SUFFIX,claudeusercontent.com," + AI,

    // X / Grok
    "DOMAIN-SUFFIX,x.ai," + AI,
    "DOMAIN-SUFFIX,grok.com," + AI,
    "DOMAIN-SUFFIX,grok.me," + AI,

    // Meta AI & Muse 全链路生态
    "DOMAIN-SUFFIX,meta.ai," + AI,
    "DOMAIN-SUFFIX,meta.com," + AI,
    "DOMAIN-SUFFIX,metaaivm.com," + AI,
    "DOMAIN-SUFFIX,facebook.com," + AI,
    "DOMAIN-SUFFIX,fbcdn.net," + AI,
    "DOMAIN-SUFFIX,cdninstagram.com," + AI,
    // WhatsApp 专属路由（走 国外媒体 / 机场专线，家宽 SOCKS5 可能会掐断 5222 端口或阻断 WhatsApp TLS）
    "DOMAIN-SUFFIX,whatsapp.com," + MEDIA,
    "DOMAIN-SUFFIX,whatsapp.net," + MEDIA,
    "DOMAIN-SUFFIX,muse.ai," + AI,

    // TikTok 生态（首选纽约家宽落地，可在「📱 TikTok」策略组自由切换）
    "GEOSITE,tiktok," + TIKTOK,
    "DOMAIN-SUFFIX,tiktok.com," + TIKTOK,
    "DOMAIN-SUFFIX,tiktokcdn.com," + TIKTOK,
    "DOMAIN-SUFFIX,tiktokv.com," + TIKTOK,
    "DOMAIN-SUFFIX,byteoversea.com," + TIKTOK,
    "DOMAIN-SUFFIX,ibytedtos.com," + TIKTOK,
    "DOMAIN-SUFFIX,ibyteimg.com," + TIKTOK,
    "DOMAIN-SUFFIX,musical.ly," + TIKTOK,

    // 其它主流 AI 平台与工具链生态
    "DOMAIN-SUFFIX,cursor.sh," + AI,
    "DOMAIN-SUFFIX,cursor.com," + AI,
    "DOMAIN-SUFFIX,perplexity.ai," + AI,
    "DOMAIN-SUFFIX,midjourney.com," + AI,
    "DOMAIN-SUFFIX,suno.ai," + AI,
    "DOMAIN-SUFFIX,suno.com," + AI,
    "DOMAIN-SUFFIX,udio.com," + AI,
    "DOMAIN-SUFFIX,elevenlabs.io," + AI,
    "DOMAIN-SUFFIX,civitai.com," + AI,
    "DOMAIN-SUFFIX,huggingface.co," + AI,
    "DOMAIN-SUFFIX,hf.space," + AI,
    "DOMAIN-SUFFIX,coze.com," + AI,
    "DOMAIN-SUFFIX,poe.com," + AI,
    "DOMAIN-SUFFIX,mistral.ai," + AI,
    "DOMAIN-SUFFIX,v0.dev," + AI,
    "DOMAIN-SUFFIX,replicate.com," + AI,
    "DOMAIN-SUFFIX,replicate.delivery," + AI,

    // AI 规则集兜底（覆盖 Runway, Ideogram, Kling, Hailuo 等冷门与未来新增 AI）
    "RULE-SET,ai_geosite," + AI,

    // Netflix 网飞（专属解锁策略组，置于 gs_reject 之前）
    "GEOSITE,netflix," + NETFLIX,
    "DOMAIN-SUFFIX,netflix.com," + NETFLIX,
    "DOMAIN-SUFFIX,nflxvideo.net," + NETFLIX,
    "DOMAIN-SUFFIX,nflxso.net," + NETFLIX,
    "DOMAIN-SUFFIX,nflxext.com," + NETFLIX,
    "DOMAIN-SUFFIX,nflximg.net," + NETFLIX,

    // Monetag 站长后台白名单，置于 gs_reject 之前防止被广告规则拦截
    "DOMAIN-SUFFIX,monetag.com," + G,
    // 京东全系直连白名单（置于 gs_reject 之前，防止前端脚本/日志/联盟跳转域名被拦截导致页面打不开）
    "GEOSITE,jd," + CN,

    "RULE-SET,gs_reject,REJECT",
    "RULE-SET,gs_lancidr,DIRECT",

    // YouTube 专属高速流媒体路由
    "GEOSITE,youtube," + YOUTUBE,
    "DOMAIN-SUFFIX,youtube.com," + YOUTUBE,
    "DOMAIN-SUFFIX,googlevideo.com," + YOUTUBE,

    // Spotify 音乐专属路由
    "GEOSITE,spotify," + SPOTIFY,

    // 微软服务分流（国内直连，海外走微软策略组）
    "GEOSITE,microsoft@cn," + CN,
    "GEOSITE,microsoft," + MS,

    // 谷歌通用服务分流（AI 部分已在上方被拦截到 🤖 AI）
    "GEOSITE,google," + GOOGLE,

    // my.telegram.org 走 AI（家宽防风控，置于 telegram.org 之前）
    "DOMAIN-SUFFIX,my.telegram.org," + AI,
    "DOMAIN-SUFFIX,telegram.org," + TG,
    "DOMAIN-SUFFIX,t.me," + TG,
    "RULE-SET,gs_telegramcidr," + TG,
    "DOMAIN-SUFFIX,github.com," + G,
    "DOMAIN-SUFFIX,moyunews.com," + G,
    "DOMAIN-SUFFIX,workbuddy.ai," + G,
    "DOMAIN-SUFFIX,lingsuan.top," + G,
    "DOMAIN-SUFFIX,aijws.com," + G,
    "IP-CIDR,107.172.9.138/32," + G + ",no-resolve",
    "DOMAIN-SUFFIX,stripe.com," + (hk.length ? HK : G),
    "DOMAIN-SUFFIX,stripe.network," + (hk.length ? HK : G),
    "DOMAIN-SUFFIX,stripecdn.com," + (hk.length ? HK : G),
    "RULE-SET,gs_apple," + APPLE,
    "RULE-SET,gs_proxy," + MEDIA,
    "GEOSITE,cn," + CN,
    "RULE-SET,gs_direct," + CN,
    "RULE-SET,gs_cncidr," + CN,
    "GEOIP,CN," + CN,
    "MATCH," + G,
  ];

  return config;
}
