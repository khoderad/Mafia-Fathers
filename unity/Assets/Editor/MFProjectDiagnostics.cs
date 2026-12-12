using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using System.Collections.Generic;

public static class MFProjectDiagnostics
{
    [MenuItem("MF/Run Project Diagnostics")]
    public static void Run()
    {
        var errors = new List<string>();
        var warnings = new List<string>();

        string[] requiredAssets =
        {
            "Assets/Scenes/Main.unity",
            "Assets/Scripts/MFCityBootstrap.cs",
            "Assets/Scripts/MFRenderTools.cs",
            "Assets/Scripts/MFBuildingKitPreview.cs",
            "Assets/Scripts/MFResidentialDistrict.cs",
            "Assets/Scripts/MFIndustrialWorkshop.cs",
            "Assets/Scripts/MFPerformanceProfile.cs",
            "Assets/Scripts/MFMaterialPalette.cs",
            "Assets/Scripts/MFPrimitiveFactory.cs",
            "Assets/Scripts/MFCommercialDistrict.cs",
            "Assets/Scripts/MFCivicDistrict.cs",
            "Assets/Scripts/MFStreetDetails.cs",
            "Assets/Scripts/MFLandmarkTowers.cs",
            "Assets/Scripts/MFCityTraffic.cs",
            "Assets/Scripts/MFGreeneryUpgrade.cs",
            "Assets/Scripts/MFSceneOptimizer.cs",
            "Assets/Scripts/MFEnvironmentPolish.cs",
            "Assets/Editor/MFAndroidBuild.cs",
            "Assets/Settings/MF_UniversalRenderPipeline.asset",
            "Assets/Settings/MF_UniversalRendererData.asset",
            "Assets/Resources/MF_URP_Lit.mat"
        };
        foreach (string path in requiredAssets) CheckAsset(path, errors);

        bool sceneInBuild = false;
        foreach (var scene in EditorBuildSettings.scenes)
            if (scene.path == "Assets/Scenes/Main.unity" && scene.enabled) sceneInBuild = true;
        if (!sceneInBuild) errors.Add("Main.unity is not enabled in Build Settings.");

        var pipeline = GraphicsSettings.defaultRenderPipeline as UniversalRenderPipelineAsset;
        if (pipeline == null)
            errors.Add("A Universal Render Pipeline asset is not assigned in Graphics settings.");
        else
        {
            var serialized = new SerializedObject(pipeline);
            var list = serialized.FindProperty("m_RendererDataList");
            var index = serialized.FindProperty("m_DefaultRendererIndex");
            if (list == null || index == null || list.arraySize == 0 ||
                index.intValue < 0 || index.intValue >= list.arraySize ||
                list.GetArrayElementAtIndex(index.intValue).objectReferenceValue == null)
                errors.Add("URP has no valid default renderer data.");
        }

        if (pipeline != null && QualitySettings.renderPipeline != pipeline)
            errors.Add("Quality settings override the default URP asset.");

        Material lit = AssetDatabase.LoadAssetAtPath<Material>("Assets/Resources/MF_URP_Lit.mat");
        if (lit == null || lit.shader == null || lit.shader.name != "Universal Render Pipeline/Lit")
            errors.Add("The Resources runtime material is missing or is not URP/Lit.");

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

        var apis = PlayerSettings.GetGraphicsAPIs(BuildTarget.Android);
        bool hasGles = System.Array.Exists(apis, api => api == GraphicsDeviceType.OpenGLES3);
        bool hasVulkan = System.Array.Exists(apis, api => api == GraphicsDeviceType.Vulkan);
        if (!hasGles) warnings.Add("OpenGL ES 3 fallback is not enabled.");
        if (!hasVulkan) warnings.Add("Vulkan is not enabled.");

        Debug.Log("MF diagnostics finished. Errors: " + errors.Count + ", warnings: " + warnings.Count + ".");
        foreach (string error in errors) Debug.LogError("[MF] " + error);
        foreach (string warning in warnings) Debug.LogWarning("[MF] " + warning);
        if (errors.Count == 0 && warnings.Count == 0)
            Debug.Log("[MF] Static project checks passed. Runtime/device validation is still required.");
    }

    private static void CheckAsset(string path, List<string> errors)
    {
        if (AssetDatabase.LoadMainAssetAtPath(path) == null)
            errors.Add("Required project asset is missing: " + path);
    }
}
