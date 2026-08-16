Option Explicit

Dim taskFileSystem, taskShell, taskScriptDirectory
Dim taskProjectDirectory, taskServerScript, taskNodeExecutable, taskCommand

If WScript.Arguments.Count < 1 Then
    WScript.Quit 1
End If

Set taskFileSystem = CreateObject("Scripting.FileSystemObject")
Set taskShell = CreateObject("WScript.Shell")

taskNodeExecutable = WScript.Arguments(0)
taskScriptDirectory = taskFileSystem.GetParentFolderName(WScript.ScriptFullName)
taskProjectDirectory = taskFileSystem.GetAbsolutePathName(taskScriptDirectory & "\..\klise-midtrans-node")
taskServerScript = taskFileSystem.BuildPath(taskProjectDirectory, "src\server.js")

If Not taskFileSystem.FileExists(taskNodeExecutable) Then
    WScript.Quit 2
End If

If Not taskFileSystem.FileExists(taskServerScript) Then
    WScript.Quit 3
End If

taskShell.CurrentDirectory = taskProjectDirectory
taskCommand = Chr(34) & taskNodeExecutable & Chr(34) & " " & Chr(34) & taskServerScript & Chr(34)
taskShell.Run taskCommand, 0, False
