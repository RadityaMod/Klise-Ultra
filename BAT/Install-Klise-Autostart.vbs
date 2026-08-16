Option Explicit

Dim taskShell, taskShortcut, taskLauncher, taskNodeExecutable, taskShortcutPath

If WScript.Arguments.Count < 3 Then
    WScript.Quit 1
End If

taskLauncher = WScript.Arguments(0)
taskNodeExecutable = WScript.Arguments(1)
taskShortcutPath = WScript.Arguments(2)

Set taskShell = CreateObject("WScript.Shell")
Set taskShortcut = taskShell.CreateShortcut(taskShortcutPath)

taskShortcut.TargetPath = taskShell.ExpandEnvironmentStrings("%WINDIR%") & "\System32\wscript.exe"
taskShortcut.Arguments = Chr(34) & taskLauncher & Chr(34) & " " & Chr(34) & taskNodeExecutable & Chr(34)
taskShortcut.WorkingDirectory = CreateObject("Scripting.FileSystemObject").GetParentFolderName(taskLauncher)
taskShortcut.Description = "Start the KLISE Node payment server"
taskShortcut.Save
