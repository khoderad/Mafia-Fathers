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
        bool emulatorValidationBuild =
            Environment.GetEnvironmentVariable("MF_ANDROID_TEST_X86_64") == "1" ||
            Array.Exists(Environment.GetCommandLineArgs(),
                arg => string.Equals(arg, "-mfAndroidTestX86_64", StringComparison.OrdinalIgnoreCase));
        string outputPath = outputDirectory + (emulatorValidationBuild
            ? "/MafiaFathers-Emulator.apk"
            : "/MafiaFathers.apk");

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
        if (!(GraphicsSettings.defaultRenderPipeline is UnityEngine.Rendering.Universal.UniversalRenderPipelineAsset))
            throw new InvalidOperationException("A valid URP asset is not assigned in Graphics settings.");

        if (QualitySettings.renderPipeline != GraphicsSettings.defaultRenderPipeline)
            throw new InvalidOperationException("Quality settings override the default URP asset.");

        Material runtimeLit = AssetDatabase.LoadAssetAtPath<Material>("Assets/Resources/MF_URP_Lit.mat");
        if (runtimeLit == null || runtimeLit.shader == null ||
            runtimeLit.shader.name != "Universal Render Pipeline/Lit")
            throw new InvalidOperationException(
                "Resources/MF_URP_Lit.mat is missing or does not use URP/Lit; refusing to build a broken-renderer APK.");

        PlayerSettings.SetApplicationIdentifier(
            BuildTargetGroup.Android, "com.mafiafathers.city");
        PlayerSettings.defaultInterfaceOrientation = UIOrientation.LandscapeLeft;
        PlayerSettings.colorSpace = ColorSpace.Linear;
        PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel26;
        // Keep the release artifact ARM64-only. CI creates a separate x86_64
        // validation build so it can be launched in the hosted Android emulator.
        PlayerSettings.Android.targetArchitectures = emulatorValidationBuild
            ? AndroidArchitecture.X86_64
            : AndroidArchitecture.ARM64;
        PlayerSettings.SetScriptingBackend(
            BuildTargetGroup.Android, ScriptingImplementation.IL2CPP);

        var options = new BuildPlayerOptions
        {
            scenes = scenes,
            locationPathName = outputPath,
            target = BuildTarget.Android,
            options = BuildOptions.CompressWithLz4HC
        };

        BuildReport report = BuildPipeline.BuildPlayer(options);
        if (report.summary.result != BuildResult.Succeeded)
        {
            throw new Exception(
                "MF Android build failed: " + report.summary.result +
                ". Check the Unity build log for details.");
        }

        Debug.Log("MF Android APK created: " + Path.GetFullPath(outputPath) +
                  " | Architecture: " + (emulatorValidationBuild ? "x86_64 emulator validation" : "ARM64 release") +
                  " | Size: " + report.summary.totalSize + " bytes");
    }
}
