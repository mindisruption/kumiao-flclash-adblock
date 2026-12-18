// FlClash / Mihomo Override Script for Android TV & TV Box (CIBN Kumiao / Youku TV Edition)
// Version: v2.0.0
// Author: mindisruption
// Homepage: https://github.com/mindisruption/kumiao-flclash-adblock
//
// Features:
// - Enables find-process-mode: always and HTTP/TLS/QUIC sniffer (parse-pure-ip: true) so HTTPDNS / raw-IP
//   connections still match domain rules accurately.
// - On Android 10+ (API 29+), blocks ALL non-80/443/53 outbound PCDN/P2P high ports of com.cibn.tv directly
//   in FlClash (no root required) while preserving LAN traffic.
// - On Android 9 and below (where Android lacks getConnectionOwnerUid), stays 100% compatible via domain-based
//   DIRECT locks and pairs with scripts/cibn_pcdn_block.sh (iptables + ip6tables) for zero-leak PCDN lockdown.
// - Blocks Kumiao/Youku/CIBN/Wasu PCDN schedulers, XCDN gateways, STUN NAT-traversal servers, HTTPDNS bypasses,
//   silent upgrades, player telemetry, and Youku/Alibaba/third-party TV ad networks (SSP/DSP/Miaozhen/ReachMax).
// - Routes all remaining Kumiao/Youku/CIBN/Wasu/Alicdn/ENS video CDN domains DIRECT (zero proxy traffic wasted).

function main(config) {
  if (!config) return config;

  config.rules = Array.isArray(config.rules) ? config.rules : [];

  // Ensure process matching works on both TUN and local mixed proxy (Android 10+)
  config["find-process-mode"] = "always";

  // Enable TLS/HTTP/QUIC sniffer so raw-IP / HTTPDNS connections with SNI still match domain rules
  config.sniffer = Object.assign(
    {
      enable: true,
      "parse-pure-ip": true,
      "override-destination": true,
      sniff: {
        HTTP: { ports: [80, "8080-8880"], "override-destination": true },
        TLS: { ports: [443, 8443] },
        QUIC: { ports: [443, 8443] }
      }
    },
    config.sniffer || {},
    { enable: true, "parse-pure-ip": true }
  );

  const kumiaoRules = [
    // 1. Kill ALL com.cibn.tv PCDN & P2P high ports (Android 10+ native; Android 9 pairs with scripts/cibn_pcdn_block.sh)
    //    Preserves standard HTTP/HTTPS/DNS (80/443/53) and LAN casting/local traffic.
    "AND,((PROCESS-NAME,com.cibn.tv),(NOT,((DST-PORT,80))),(NOT,((DST-PORT,443))),(NOT,((DST-PORT,53))),(NOT,((IP-CIDR,192.168.0.0/16,no-resolve))),(NOT,((IP-CIDR,10.0.0.0/8,no-resolve))),(NOT,((IP-CIDR,172.16.0.0/12,no-resolve))),(NOT,((IP-CIDR,127.0.0.0/8,no-resolve)))),REJECT",

    // 2. CIBN / Youku / Wasu PCDN schedulers, XCDN gateways, STUN NAT-traversal, telemetry & silent upgrades
    "DOMAIN,pss.alicdn.com,REJECT",
    "DOMAIN-KEYWORD,-pcdn.,REJECT",
    "DOMAIN-KEYWORD,-xcdn.,REJECT",
    "DOMAIN-SUFFIX,stun.cp12.ott.cibntv.net,REJECT",
    "DOMAIN-SUFFIX,stun.cp12.wasu.tv,REJECT",
    "DOMAIN-SUFFIX,mus-nettech.cp31.ott.cibntv.net,REJECT",
    "DOMAIN-SUFFIX,player-tel-lg.cp31.ott.cibntv.net,REJECT",
    "DOMAIN-SUFFIX,player-lg.cp31.ott.cibntv.net,REJECT",
    "DOMAIN-SUFFIX,player-mob-lg.cp31.ott.cibntv.net,REJECT",
    "DOMAIN-SUFFIX,player-mob-lg.youku.com,REJECT",
    "DOMAIN-SUFFIX,alarm-acs.cp31.ott.cibntv.net,REJECT",
    "DOMAIN-SUFFIX,appupgrade.cp12.ott.cibntv.net,REJECT",
    "DOMAIN-SUFFIX,appupgrade.cp12.wasu.tv,REJECT",
    "DOMAIN-SUFFIX,market-m.cp12.ott.cibntv.net,REJECT",
    "DOMAIN-SUFFIX,market-m.cp12.wasu.tv,REJECT",

    // 3. Youku / Alibaba / Third-party TV Ads, DSP/SSP, UT Trackers & HTTPDNS
    "DOMAIN-SUFFIX,ad.youku.com,REJECT",
    "DOMAIN-SUFFIX,youku-dsp-cdn.youku.com,REJECT",
    "DOMAIN-SUFFIX,cad.youku.com,REJECT",
    "DOMAIN-SUFFIX,atm.youku.com,REJECT",
    "DOMAIN-SUFFIX,iyes.youku.com,REJECT",
    "DOMAIN-SUFFIX,stat.youku.com,REJECT",
    "DOMAIN-SUFFIX,ykad-data.youku.com,REJECT",
    "DOMAIN-SUFFIX,ems.youku.com,REJECT",
    "DOMAIN-SUFFIX,p-log.ykimg.com,REJECT",
    "DOMAIN-SUFFIX,miaozhen.com,REJECT",
    "DOMAIN-SUFFIX,reachmax.cn,REJECT",
    "DOMAIN-SUFFIX,in-neo.cn,REJECT",
    "DOMAIN-SUFFIX,amdc.cp12.ott.cibntv.net,REJECT",
    "DOMAIN-SUFFIX,amdc.m.taobao.com,REJECT",
    "DOMAIN-SUFFIX,amdcopen.m.taobao.com,REJECT",
    "DOMAIN-SUFFIX,amdc-sibling.alipay.com,REJECT",
    "DOMAIN-SUFFIX,ut.taobao.com,REJECT",
    "DOMAIN-KEYWORD,adash,REJECT",
    "DOMAIN-SUFFIX,market.m.taobao.com,REJECT",
    "DOMAIN-SUFFIX,mdap.alipay.com,REJECT",
    "DOMAIN-SUFFIX,loggw.alipay.com,REJECT",
    "DOMAIN-SUFFIX,loggw-ex.alipay.com,REJECT",
    "DOMAIN-SUFFIX,mmstat.com,REJECT",
    "DOMAIN-SUFFIX,tanx.com,REJECT",
    "DOMAIN-SUFFIX,umeng.com,REJECT",
    "DOMAIN-SUFFIX,umengcloud.com,REJECT",

    // 4. Lock remaining Kumiao / Youku / CIBN / Wasu / Alicdn / ENS video CDN domains to DIRECT (Android 9+ compatible)
    "DOMAIN-SUFFIX,cibntv.net,DIRECT",
    "DOMAIN-SUFFIX,wasu.tv,DIRECT",
    "DOMAIN-SUFFIX,youku.com,DIRECT",
    "DOMAIN-SUFFIX,ykimg.com,DIRECT",
    "DOMAIN-SUFFIX,alicdn.com,DIRECT",
    "DOMAIN-SUFFIX,soku.com,DIRECT",
    "DOMAIN-SUFFIX,mmcdn.cn,DIRECT",
    "DOMAIN-KEYWORD,ens-cache,DIRECT",
    "PROCESS-NAME,com.cibn.tv,DIRECT"
  ];

  // Prepend without duplicates while keeping all existing subscription rules intact
  const existing = new Set(config.rules);
  const toPrepend = kumiaoRules.filter((rule) => !existing.has(rule));
  config.rules = [...toPrepend, ...config.rules];

  return config;
}
