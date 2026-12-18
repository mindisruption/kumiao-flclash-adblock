#!/system/bin/sh
# Kernel-level IPv4 + IPv6 PCDN Firewall for CIBN Kumiao (com.cibn.tv)
# Intended for rooted Android TV boxes (especially Android 9 / API 28 and below,
# where non-root VPN apps cannot match PROCESS-NAME via ConnectivityManager).
#
# Policy:
# - Dynamically resolves com.cibn.tv's Linux UID from /data/system/packages.list.
# - Allows loopback, private LAN (for casting/local access), UDP 53 (DNS), and TCP 80/443/53.
# - REJECTs all other outbound IPv4 & IPv6 packets (UDP/TCP high-port PCDN & P2P hole-punching).

PKG="com.cibn.tv"
CHAIN="CIBN_PCDN_BLOCK"

UID=$(awk -v p="$PKG" '$1==p{print $2}' /data/system/packages.list 2>/dev/null)
if [ -z "$UID" ]; then
  UID=$(grep "^${PKG} " /data/system/packages.list 2>/dev/null | cut -d' ' -f2)
fi
[ -z "$UID" ] && exit 0

# --- IPv4 ---
iptables -N "$CHAIN" 2>/dev/null
iptables -F "$CHAIN"
iptables -A "$CHAIN" -d 127.0.0.0/8 -j RETURN
iptables -A "$CHAIN" -d 192.168.0.0/16 -j RETURN
iptables -A "$CHAIN" -d 10.0.0.0/8 -j RETURN
iptables -A "$CHAIN" -d 172.16.0.0/12 -j RETURN
iptables -A "$CHAIN" -p udp --dport 53 -j RETURN
iptables -A "$CHAIN" -p tcp -m multiport --dports 80,443,53 -j RETURN
iptables -A "$CHAIN" -j REJECT --reject-with icmp-port-unreachable
while iptables -D OUTPUT -m owner --uid-owner "$UID" -j "$CHAIN" 2>/dev/null; do :; done
iptables -I OUTPUT 1 -m owner --uid-owner "$UID" -j "$CHAIN"

# --- IPv6 ---
if command -v ip6tables >/dev/null 2>&1; then
  ip6tables -N "$CHAIN" 2>/dev/null
  ip6tables -F "$CHAIN"
  ip6tables -A "$CHAIN" -d ::1/128 -j RETURN
  ip6tables -A "$CHAIN" -d fe80::/10 -j RETURN
  ip6tables -A "$CHAIN" -d fc00::/7 -j RETURN
  ip6tables -A "$CHAIN" -p udp --dport 53 -j RETURN
  ip6tables -A "$CHAIN" -p tcp -m multiport --dports 80,443,53 -j RETURN
  ip6tables -A "$CHAIN" -j REJECT
  while ip6tables -D OUTPUT -m owner --uid-owner "$UID" -j "$CHAIN" 2>/dev/null; do :; done
  ip6tables -I OUTPUT 1 -m owner --uid-owner "$UID" -j "$CHAIN"
fi
