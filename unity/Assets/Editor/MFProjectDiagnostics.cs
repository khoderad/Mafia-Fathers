using UnityEditor;
using UnityEditor.Build;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using System.Collections.Generic;

/// <summary>
/// Read-only checks for the MF Unity project setup.
/// Run from MF > Run Project Diagnostics.
/// </summary>
public static class MFProjectDiagnostics
{
    [MenuItem("MF/Run Project Diagnostics")]
    public static void Run()
    {
        var errors = new List<string>();
        var warnings = new List<string>();

        CheckAsset("Assets/Scenes/Main.unity", errors);
        CheckAsset("Assets/Scripts/MFCityBootstrap.cs", errors);
        CheckAsset("Assets/Scripts/MFRenderTools.cs", errors);
        CheckAsset("Assets/Scripts/MFBuildingKitPreview.cs", errors);
        CheckAsset("Assets/Scripts/MFResidentialDistrict.cs", errors);
        CheckAsset("Assets/Scripts/MFIndustrialWorkshop.cs", errors);
        CheckAsset("Assets/Scripts/MFPerformanceProfile.cs", errors);
        CheckAsset("Assets/Scripts/MFMaterialPalette.cs", errors);
        CheckAsset("Assets/Scripts/MFPrimitiveFactory.cs", errors);
        CheckAsset("Assets/Scripts/MFCommercialDistrict.cs", errors);
        CheckAsset("Assets/Scripts/MFCivicDistrict.cs", errors);
        CheckAsset("Assets/Scripts/MFStreetDetails.cs", errors);
        CheckAsset("Assets/Scripts/MFLandmarkTowers.cs", errors);
        CheckAsset("Assets/Scripts/MFCityTraffic.cs", errors);
        CheckAsset("Assets/Scripts/MFGreeneryUpgrade.cs", errors);
        CheckAsset("Assets/Scripts/MFSceneOptimizer.cs", errors);
        CheckAsset("Assets/Scripts/MFEnvironmentPolish.cs", errors);

        bool sceneInBuild = false;
        foreach (var scene in EditorBuildSettings.scenes)
        {
            if (scene.path == "Assets/Scenes/Main.unity" && scene.enabled)
                sceneInBuild = true;
        }
        if (!sceneInBuild)
            errors.Add("Main.unity is not enabled in Build Settings.");

        if (GraphicsSettings.defaultRenderPipeline == null)
            warnings.Add("No default Scriptable Render Pipeline is assigned.");
        else if (!(GraphicsSettings.defaultRenderPipeline is UniversalRenderPipelineAsset))
            errors.Add("The default render pipeline is not a URP asset.");

        string appId = PlayerSettings.GetApplicationIdentifier(BuildTargetGroup.Android);
        if (appId != "com.mafiafathers.city")
            warnings.Add("Android Application Identifier is '" + appId + "'; expected com.mafiafathers.city.");

        if (PlayerSettings.colorSpace != ColorSpace.Linear)
            warnings.Add("Color Space is not Linear.");

        if (PlayerSettings.defaultInterfaceOrientation != UIOrientation.LandscapeLeft)
            warnings.Add("Default orientation is not Landscape Left.");

        if (PlayerSettings.Android.minSdkVersion < AndroidSdkVersions.AndroidApiLevel26)
            warnings.Add("Android minimum API is below 26.");

        if ((PlayerSettings.Android.targetArchitectures & AndroidArchitecture.ARM64) == 0)
            warnings.Add("ARM64 is not enabled for Android.");

        Debug.Log("MF diagnostics finished. Errors: " + errors.Count + ", warnings: " + warnings.Count + ".");
        foreach (string error in errors) Debug.LogError("[MF] " + error);
        foreach (string warning in warnings) Debug.LogWarning("[MF] " + warning);

        if (errors.Count == 0 && warnings.Count == 0)
            Debug.Log("[MF] Project configuration checks passed. This does not compile or render the scene.");
        else
            Debug.Log("[MF] Fix reported items, then run diagnostics again. This check does not compile or render the scene.");
    }

    private static void CheckAsset(string path, List<string> errors)
    {
        if (AssetDatabase.LoadMainAssetAtPath(path) == null)
            errors.Add("Required project asset is missing: " + path);
    }
}
