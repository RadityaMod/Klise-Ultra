param([Parameter(Mandatory=$true)][string]$GraphPath,[Parameter(Mandatory=$true)][string]$OutputPath)
$ErrorActionPreference='Stop'
$g=Get-Content -Raw -LiteralPath $GraphPath | ConvertFrom-Json
$types=@('file','config','document','service','pipeline','table','schema','resource','endpoint')
$nodes=@($g.nodes | Where-Object { $types -contains $_.type })
$ids=@{}; foreach($n in $nodes){$ids[$n.id]=$true}
$edges=@($g.edges | Where-Object {$ids.ContainsKey($_.source) -and $ids.ContainsKey($_.target)})
$imports=@($edges | Where-Object {$_.type -eq 'imports'})
[ordered]@{fileNodes=$nodes;importEdges=$imports;allEdges=$edges} | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $OutputPath -Encoding utf8
