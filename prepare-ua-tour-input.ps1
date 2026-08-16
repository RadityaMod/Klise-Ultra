param([Parameter(Mandatory=$true)][string]$GraphPath,[Parameter(Mandatory=$true)][string]$LayersPath,[Parameter(Mandatory=$true)][string]$OutputPath)
$ErrorActionPreference='Stop'
$g=Get-Content -Raw -LiteralPath $GraphPath | ConvertFrom-Json
$l=Get-Content -Raw -LiteralPath $LayersPath | ConvertFrom-Json
[ordered]@{nodes=@($g.nodes);edges=@($g.edges);layers=@($l)} | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $OutputPath -Encoding utf8
