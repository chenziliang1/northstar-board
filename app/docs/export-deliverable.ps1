$ErrorActionPreference = 'Stop'

$docsDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$markdownPath = Join-Path $docsDir 'assessment-deliverable.md'
$docxPath = Join-Path $docsDir 'firstname_lastname_task_manager_assessment.docx'
$htmlPath = Join-Path $docsDir 'firstname_lastname_task_manager_assessment.html'
$cssName = 'deliverable.css'

pandoc $markdownPath -o $docxPath
pandoc $markdownPath -o $htmlPath --standalone --css $cssName --metadata title="Northstar Board Assessment"

Write-Host "Generated:"
Write-Host " - $docxPath"
Write-Host " - $htmlPath"
