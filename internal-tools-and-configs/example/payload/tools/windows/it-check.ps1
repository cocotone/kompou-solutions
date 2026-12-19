# 社内共通の設定が入っているかを確かめる
$base = Join-Path $env:ProgramData 'Example Corp'
foreach ($f in 'vpn\example-vpn.ovpn', 'vpn\proxy.json', 'certs\example-root-ca.crt') {
    $p = Join-Path $base $f
    if (Test-Path $p) { "OK       $p" } else { "missing  $p" }
}
