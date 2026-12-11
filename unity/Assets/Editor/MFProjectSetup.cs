using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

[InitializeOnLoad]
public static class MFProjectSetup
{
    private const string SettingsFolder = "Assets/Settings";
    private const string ScenePath = "Assets/Scenes/Main.unity";

    static MFProjectSetup()
    {
        EditorApplication.delayCall += EnsureProjectSetup;
    }

    [MenuItem("MF/Initialize Android URP Project")]
    public static void EnsureProjectSetup()
    {
        if (!AssetDatabase.IsValidFolder(SettingsFolder))
            AssetDatabase.CreateFolder("Assets", "Settings");
        if (!AssetDatabase.IsValidFolder("Assets/Scenes"))
            AssetDatabase.CreateFolder("Assets", "Scenes");

        var pipelineGuids = AssetDatabase.FindAssets("t:UniversalRenderPipelineAsset", new[] { SettingsFolder });
        if (pipelineGuids.Length == 0)
        {
            Selection.activeObject = AssetDatabase.LoadAssetAtPath<DefaultAsset>(SettingsFolder);
            EditorApplication.ExecuteMenuItem("Assets/Create/Rendering/URP Asset (with Universal Renderer)");
            EditorApplication.delayCall += AssignPipeline;
        }
        else
        {
            AssignPipeline();
        }

        EditorBuildSettings.scenes = new[]
        {
            new EditorBuildSettingsScene(ScenePath, true)
        };
        PlayerSettings.defaultInterfaceOrientation = UIOrientation.LandscapeLeft;
        PlayerSettings.SetApplicationIdentifier(BuildTargetGroup.Android, "com.mafiafathers.city");
        PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel26;
        PlayerSettings.SetScriptingBackend(BuildTargetGroup.Android, ScriptingImplementation.IL2CPP);
        PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
        PlayerSettings.colorSpace = ColorSpace.Linear;
        PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.Android, false);
        PlayerSettings.SetGraphicsAPIs(BuildTarget.Android, new[]
        {
            GraphicsDeviceType.Vulkan,
            GraphicsDeviceType.OpenGLES3
        });
        AssetDatabase.SaveAssets();
    }

    private static void AssignPipeline()
    {
        var guids = AssetDatabase.FindAssets("t:UniversalRenderPipelineAsset", new[] { SettingsFolder });
        if (guids.Length == 0) return;
        string path = AssetDatabase.GUIDToAssetPath(guids[0]);
        var pipeline = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(path);
        if (pipeline == null) return;
        GraphicsSettings.defaultRenderPipeline = pipeline;
        QualitySettings.renderPipeline = pipeline;
        EditorUtility.SetDirty(pipeline);
        AssetDatabase.SaveAssets();
    }
}
