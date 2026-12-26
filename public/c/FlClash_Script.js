/**
 * FlClash (Android) 旗舰精细化分流覆写脚本
 * 已同步 PC 端最新架构：
 * 1. 纽约静态家宽 SOCKS5 双跳链式代理（🤖 AI & 📱 TikTok 首选落地）
 * 2. 独立策略组：📱 TikTok / 🎬 Netflix / 📹 YouTube / 🎵 Spotify / 🔍 谷歌服务 / Ⓜ️ 微软服务
 * 3. AI 与谷歌常规服务精准隔离 + 微软内外智能分流 + 安卓端 QUIC 拦截与省电优化
 */
function main(config) {
  if (!config || typeof config !== "object") return config;
  const proxies = Array.isArray(config.proxies) ? config.proxies : [];
  if (!proxies.length) return config;

  // 1. 过滤机场无效信息节点与高倍率节点（> 2x）
  const keep = proxies.filter((p) => {
    const n = p && p.name ? String(p.name) : "";
    if (!n) return false;
    if (/(官网|到期|剩余|流量|通知|群组|电报群|重置|过期|订阅|网址|套餐)/i.test(n)) return false;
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

  const uniq = (arr) => Array.from(new Set(arr));
  const autoPool = uniq([].concat(hk, jp, us, sg, tw, kr, gb, de));
  const pool = autoPool.length ? autoPool : names;
  const aiList = uniq([].concat(us, jp, names));

  // 3. 策略组名称常量定义
  const G = "🚀 节点选择";
  const AUTO = "♻️ 自动选择";
  const AI = "🤖 AI";
  const TIKTOK = "📱 TikTok";
  const NETFLIX = "🎬 Netflix";
  const YOUTUBE = "📹 YouTube";
  const SPOTIFY = "🎵 Spotify";
  const GOOGLE = "🔍 谷歌服务";
  const MICROSOFT = "Ⓜ️ 微软服务";
  const TG = "✈️ Telegram";
  const MEDIA = "🌍 国外媒体";
  const APPLE = "🍎 苹果服务";
  const CN = "🎯 国内直连";
  const HK = "🇭🇰 香港";

  // 策略组通用参数（懒测速 + 防抖动，手机端省电）
  const groupBaseOption = {
    interval: 300,
    timeout: 3000,
    lazy: true,
    "max-failed-times": 3,
  };

  const iconBase = "https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/";

  // 4. SOCKS5 落地节点（链式代理：前置机场中转 + 纽约静态家宽 SOCKS5 落地）
  const nyResidentialProxy = {
    name: "🇺🇸 纽约静态家宽-落地",
    type: "socks5",
    server: "205.186.120.144",
    port: 50101,
    username: "evergreen333",
    password: "7A7wgjoC99",
    udp: true,
    "dialer-proxy": G,
  };

  // Notte Proxy Gateway HTTPS 住宅代理（API Key 直连模式，强制 443 TLS）
  // 如需指定加州城市，可将 username 改为 "city-los.angeles_sticky-clash1" 或 "city-san.jose_sticky-clash1"（以 Notte 实际支持为准）
  const notteProxy = {
    name: "🏠 Notte-美国住宅",
    type: "http",
    server: "proxy.notte.cc",
    port: 443,
    username: "country-us_sticky-clash1", // 默认美国粘性 IP
    password: "sk-notte-org-0f5ff0a715ba44b89dc9ccdfca3fa21fc620aea2e70845b99419d1cd5cfe64a0", // Notte API Key
    tls: true,
    sni: "proxy.notte.cc",
    "dialer-proxy": G, // 前置代理：通过 "🚀 节点选择" 策略组中转
  };

  // 第二个 Notte 住宅代理：指定加州洛杉矶（已实测 city-los.angeles 出口有效）
  const notteLAProxy = {
    name: "🏠 Notte-洛杉矶住宅",
    type: "http",
    server: "proxy.notte.cc",
    port: 443,
    username: "city-los.angeles_sticky-la1", // 洛杉矶粘性住宅 IP
    password: "sk-notte-org-a0a8360f23f54059ab12b5a392e7a00addead555b908485b9ac295ee60ee6ac3", // 第二个 Notte 账号 API Key
    tls: true,
    sni: "proxy.notte.cc",
    "dialer-proxy": G, // 前置代理：通过 "🚀 节点选择" 策略组中转
  };

  const residentialNames = [nyResidentialProxy.name, notteProxy.name, notteLAProxy.name];

  // 5. 核心策略组列表（全量同步 PC 端新增的 6 大精细化分组）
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
      proxies: residentialNames.concat(aiList.filter((n) => !residentialNames.includes(n))),
      icon: iconBase + "ChatGPT.png",
    },
    {
      ...groupBaseOption,
      name: TIKTOK,
      type: "select",
      url: "https://www.tiktok.com/generate_204",
      proxies: residentialNames.concat([G, AUTO, "DIRECT"], aiList.filter((n) => !residentialNames.includes(n))),
      icon: iconBase + "TikTok.png",
    },
    {
      ...groupBaseOption,
      name: NETFLIX,
      type: "select",
      url: "https://www.netflix.com/title/80018499",
      proxies: [G, AUTO, "DIRECT"].concat(residentialNames),
      icon: iconBase + "Netflix.png",
    },
    {
      ...groupBaseOption,
      name: YOUTUBE,
      type: "select",
      url: "https://www.youtube.com/generate_204",
      proxies: [G, AUTO, "DIRECT"].concat(residentialNames),
      icon: iconBase + "YouTube.png",
    },
    {
      ...groupBaseOption,
      name: SPOTIFY,
      type: "select",
      url: "https://www.spotify.com",
      proxies: [G, AUTO, "DIRECT"].concat(residentialNames),
      icon: iconBase + "Spotify.png",
    },
    {
      ...groupBaseOption,
      name: GOOGLE,
      type: "select",
      url: "https://www.google.com/generate_204",
      proxies: [G, AUTO, "DIRECT"].concat(residentialNames),
      icon: iconBase + "Google_Search.png",
    },
    {
      ...groupBaseOption,
      name: MICROSOFT,
      type: "select",
      url: "https://www.msftconnecttest.com/connecttest.txt",
      proxies: ["DIRECT", G, AUTO],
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
      icon: iconBase + "Global.png",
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

  // 6. 动态按需追加地区策略组，并自动聚合到所有应用策略组中
  const targetGroupsForRegions = [NETFLIX, YOUTUBE, SPOTIFY, GOOGLE, MICROSOFT, TG, MEDIA];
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
    targetGroupsForRegions.forEach((gName) => {
      const grp = groups.find((g) => g.name === gName);
      if (grp) grp.proxies.push(name);
    });
    const tkGrp = groups.find((g) => g.name === TIKTOK);
    if (tkGrp) tkGrp.proxies.splice(2, 0, name); // 插入到 nyResidentialProxy, G 之后
  };
  addRegion("🇭🇰 香港", hk, "Hong_Kong.png");
  addRegion("🇯🇵 日本", jp, "Japan.png");
  addRegion("🇺🇸 美国", us, "United_States.png");
  addRegion("🇸🇬 新加坡", sg, "Singapore.png");
  addRegion("🇹🇼 台湾", tw, "China.png");
  addRegion("🇰🇷 韩国", kr, "Korea.png");
  addRegion("🇬🇧 英国", gb, "United_Kingdom.png");
  addRegion("🇩🇪 德国", de, "Germany.png");

  // 7. 收纳冷门国家节点为「🌐 其他节点」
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

  config.proxies = keep
    .filter((p) => !residentialNames.includes(p.name))
    .concat([nyResidentialProxy, notteProxy, notteLAProxy]);
  config["proxy-groups"] = groups;

  // 8. 安卓 FlClash 内核调优（关闭桌面进程严格匹配，启用低内存与长连接保活）
  config["mode"] = "rule";
  config["ipv6"] = false;
  config["tcp-concurrent"] = true;
  config["unified-delay"] = true;
  config["keep-alive-interval"] = 1800;
  config["find-process-mode"] = "off"; // 安卓 VPN 模式下关闭进程匹配，最省电且防规则失灵
  config["geodata-mode"] = true;
  config["geodata-loader"] = "memconservative";
  config["geo-auto-update"] = true;
  config["geo-update-interval"] = 24;

  config.profile = Object.assign({}, config.profile || {}, {
    "store-selected": true,
    "store-fake-ip": true,
  });

  config.ntp = {
    enable: true,
    "write-to-system": false,
    server: "cn.ntp.org.cn",
  };

  // 9. 域名嗅探配置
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
    "skip-domain": ["+.apple.com", "Mijia Cloud", "+.oray.com", "+.push.apple.com"],
  };

  // 10. 安卓防 DNS 泄露与 Fake-IP 增强
  config.dns = {
    enable: true,
    ipv6: false,
    "prefer-h3": true,
    "use-hosts": true,
    "use-system-hosts": false,
    "respect-rules": true,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "default-nameserver": ["223.5.5.5", "119.29.29.29", "1.1.1.1"],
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
      "time.*.com",
      "ntp.*.com",
      "+.msftconnecttest.com",
      "+.msftncsi.com",
      "localhost.ptlogin2.qq.com",
    ],
  };

  // 11. 规则集（保留 Loyalsoldier 基础集 + MetaCubeX 二进制 AI 兜底规则集）
  config["rule-providers"] = {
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
    ai_geosite: {
      type: "http", behavior: "domain", format: "mrs", interval: 86400,
      url: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/category-ai-!cn.mrs",
      path: "./ruleset/category-ai-!cn.mrs",
    },
  };

  // 12. 精细化优先级分流规则体系（与 PC 端严格对齐）
  config.rules = [
    // ① 局域网与 QUIC / 公网 IPv6 拦截（解决移动网络双跳代理偶发断流及 IPv6 bind6 卡顿）
    "RULE-SET,gs_private,DIRECT",
    "AND,((NETWORK,UDP),(DST-PORT,443)),REJECT",
    "IP-CIDR6,2000::/3,REJECT,no-resolve",

    // ② IP 检测与个人站长白名单
    "DOMAIN-SUFFIX,ipinfo.io," + AI,
    "DOMAIN-SUFFIX,ip2location.com," + AI,
    "DOMAIN-SUFFIX,dedirock.com," + AI,
    "DOMAIN-SUFFIX,adsterra.com," + MEDIA,
    "DOMAIN-SUFFIX,ncat21.com," + MEDIA,

    // ③ AI 绝对优先保护（置于谷歌常规服务与 gs_reject 之前，防止被普通谷歌组劫持或广告规则误杀）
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
    "DOMAIN-SUFFIX,generativelanguage.googleapis.com," + AI,
    "DOMAIN-SUFFIX,alkalimakersuite-pa.clients6.google.com," + AI,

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

    // Meta AI & Muse 全链路生态（WhatsApp 剥离至 国外媒体 防家宽阻断 5222 端口）
    "DOMAIN-SUFFIX,meta.ai," + AI,
    "DOMAIN-SUFFIX,meta.com," + AI,
    "DOMAIN-SUFFIX,metaaivm.com," + AI,
    "DOMAIN-SUFFIX,facebook.com," + AI,
    "DOMAIN-SUFFIX,fbcdn.net," + AI,
    "DOMAIN-SUFFIX,cdninstagram.com," + AI,
    "DOMAIN-SUFFIX,whatsapp.com," + MEDIA,
    "DOMAIN-SUFFIX,whatsapp.net," + MEDIA,
    "DOMAIN-SUFFIX,muse.ai," + AI,

    // 其它主流 AI 平台与官方二进制规则集兜底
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
    "RULE-SET,ai_geosite," + AI,

    // ④ 国际版抖音 TikTok 专属防风控分流（首选纽约静态家宽，支持一键切回机场）
    "GEOSITE,tiktok," + TIKTOK,
    "DOMAIN-SUFFIX,tiktok.com," + TIKTOK,
    "DOMAIN-SUFFIX,tiktokcdn.com," + TIKTOK,
    "DOMAIN-SUFFIX,tiktokv.com," + TIKTOK,
    "DOMAIN-SUFFIX,byteoversea.com," + TIKTOK,
    "DOMAIN-SUFFIX,ibytedtos.com," + TIKTOK,
    "DOMAIN-SUFFIX,ibyteimg.com," + TIKTOK,
    "DOMAIN-SUFFIX,musical.ly," + TIKTOK,

    // ⑤ Netflix 提前分流（置于 gs_reject 之前，防止播放心跳与遥测被当成广告拦截）
    "GEOSITE,netflix," + NETFLIX,
    "DOMAIN-SUFFIX,netflix.com," + NETFLIX,
    "DOMAIN-SUFFIX,nflxvideo.net," + NETFLIX,
    "DOMAIN-SUFFIX,nflxso.net," + NETFLIX,
    "DOMAIN-SUFFIX,nflxext.com," + NETFLIX,
    "DOMAIN-SUFFIX,nflximg.net," + NETFLIX,

    // ⑥ YouTube 与 Spotify 独立媒体分流
    "GEOSITE,youtube," + YOUTUBE,
    "DOMAIN-SUFFIX,youtube.com," + YOUTUBE,
    "DOMAIN-SUFFIX,googlevideo.com," + YOUTUBE,
    "DOMAIN-SUFFIX,ytimg.com," + YOUTUBE,
    "DOMAIN-SUFFIX,youtu.be," + YOUTUBE,

    "GEOSITE,spotify," + SPOTIFY,
    "DOMAIN-SUFFIX,spotify.com," + SPOTIFY,
    "DOMAIN-SUFFIX,scdn.co," + SPOTIFY,
    "DOMAIN-SUFFIX,spotifycdn.com," + SPOTIFY,

    // ⑦ 谷歌常规生态（与顶部 Gemini/AI Studio 严格隔离，避免常规搜索/Play 商店占用家宽）
    "GEOSITE,google," + GOOGLE,
    "DOMAIN-SUFFIX,google.com," + GOOGLE,
    "DOMAIN-SUFFIX,googleapis.com," + GOOGLE,
    "DOMAIN-SUFFIX,googleusercontent.com," + GOOGLE,
    "DOMAIN-SUFFIX,gstatic.com," + GOOGLE,

    // ⑧ 微软服务智能内外分流（国内 CDN/Windows Update 直连，海外接口走代理）
    "GEOSITE,microsoft@cn," + CN,
    "GEOSITE,microsoft," + MICROSOFT,
    "DOMAIN-SUFFIX,microsoft.com," + MICROSOFT,
    "DOMAIN-SUFFIX,live.com," + MICROSOFT,
    "DOMAIN-SUFFIX,office.com," + MICROSOFT,
    "DOMAIN-SUFFIX,office365.com," + MICROSOFT,
    "DOMAIN-SUFFIX,outlook.com," + MICROSOFT,
    "DOMAIN-SUFFIX,onedrive.com," + MICROSOFT,
    "DOMAIN-SUFFIX,bing.com," + MICROSOFT,

    // ⑨ 站长后台白名单、京东直连白名单、广告拦截与局域网 IP
    "DOMAIN-SUFFIX,monetag.com," + G,
    "GEOSITE,jd," + CN,
    "RULE-SET,gs_reject,REJECT",
    "RULE-SET,gs_lancidr,DIRECT",

    // ⑩ Telegram、个人业务与 Stripe 支付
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

    // ⑪ 苹果服务、通用代理与国内直连兜底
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
