using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;
using UnityEngine.Rendering;

public static class MFAndroidBuild
{
    [MenuItem("MF/Build Android APK")]
    public static void Build()
    {
        const string outputDirectory = "Build/Android";
        const string outputPath = outputDirectory + "/MafiaFathers.apk";

        Directory.CreateDirectory(outputDirectory);

        string[] scenes = { "Assets/Scenes/Main.unity" };
        foreach (string scene in scenes)
        {
            if (!File.Exists(scene))
                throw new FileNotFoundException("Required scene was not found: " + scene);
        }

        EditorUserBuildSettings.SwitchActiveBuildTarget(
            BuildTargetGroup.Android, BuildTarget.Android);

        // Guarantee URP exists and is assigned before the player is built.
        MFProjectSetup.EnsureProjectSetup();
        if (GraphicsSettings.defaultRenderPipeline == null)
            throw new InvalidOperationException("URP pipeline was not assigned; refusing to build a pink-screen APK.");

        PlayerSettings.SetApplicationIdentifier(
            BuildTargetGroup.Android, "com.mafiafathers.city");
        PlayerSettings.defaultInterfaceOrientation = UIOrientation.LandscapeLeft;
        PlayerSettings.colorSpace = ColorSpace.Linear;
        PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel26;
        PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
        PlayerSettings.SetScriptingBackend(
            BuildTargetGroup.Android, ScriptingImplementation.IL2CPP);

        var options = new BuildPlayerOptions
        {
            scenes = scenes,
            locationPathName = outputPath,
            target = BuildTarget.Android,
            options = BuildOptions.None
        };

        BuildReport report = BuildPipeline.BuildPlayer(options);
        if (report.summary.result != BuildResult.Succeeded)
        {
            throw new Exception(
                "MF Android build failed: " + report.summary.result +
                ". Check the Unity build log for details.");
        }

        Debug.Log("MF Android APK created: " + Path.GetFullPath(outputPath) +
                  " | Size: " + report.summary.totalSize + " bytes");
    }
}
