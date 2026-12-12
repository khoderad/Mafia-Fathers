using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

public static class MFProjectSetup
{
    private const string SettingsFolder = "Assets/Settings";
    private const string PipelinePath = SettingsFolder + "/MF_UniversalRenderPipeline.asset";
    private const string RendererPath = SettingsFolder + "/MF_UniversalRendererData.asset";
    private const string ScenePath = "Assets/Scenes/Main.unity";
    private const string ResourcesFolder = "Assets/Resources";
    private const string LitMaterialPath = ResourcesFolder + "/MF_URP_Lit.mat";

    [MenuItem("MF/Initialize Android URP Project")]
    public static void EnsureProjectSetup()
    {
        if (!AssetDatabase.IsValidFolder(SettingsFolder))
            AssetDatabase.CreateFolder("Assets", "Settings");

        UniversalRenderPipelineAsset pipeline = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(PipelinePath);

        if (pipeline == null)
        {
            string[] guids = AssetDatabase.FindAssets("t:UniversalRenderPipelineAsset");
            if (guids.Length > 0)
            {
                string existingPath = AssetDatabase.GUIDToAssetPath(guids[0]);
                pipeline = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(existingPath);
            }
        }

        if (pipeline == null)
        {
            // URP 17.3 factory creates a pipeline asset with its default Universal Renderer.
            pipeline = UniversalRenderPipelineAsset.Create();
            pipeline.name = "MF_UniversalRenderPipeline";
            AssetDatabase.CreateAsset(pipeline, PipelinePath);
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log("MF: Created URP pipeline asset at " + PipelinePath);
        }

        if (pipeline == null)
            throw new System.InvalidOperationException("MF: Could not create or load a Universal Render Pipeline asset.");

        EnsureRuntimeLitMaterial();

        // URP 17 keeps renderer references in serialized fields; the older
        // scriptableRendererData property is not part of this Unity version's API.
        var serializedPipeline = new SerializedObject(pipeline);
        var rendererList = serializedPipeline.FindProperty("m_RendererDataList");
        var defaultRendererIndex = serializedPipeline.FindProperty("m_DefaultRendererIndex");

        if (rendererList == null || defaultRendererIndex == null)
            throw new System.InvalidOperationException(
                "MF: URP renderer settings were not found in the pipeline asset. " +
                "Cannot safely configure a default renderer for this URP version.");

        bool hasValidDefaultRenderer =
            rendererList.arraySize > 0 &&
            defaultRendererIndex.intValue >= 0 &&
            defaultRendererIndex.intValue < rendererList.arraySize &&
            rendererList.GetArrayElementAtIndex(defaultRendererIndex.intValue).objectReferenceValue != null;

        if (!hasValidDefaultRenderer)
        {
            // Create a persistent Universal Renderer Data asset directly. The
            // built-in factory queries the pipeline's default material before
            // the renderer is assigned, which emits missing-renderer errors.
            ScriptableRendererData rendererData =
                AssetDatabase.LoadAssetAtPath<UniversalRendererData>(RendererPath);

            if (rendererData == null)
            {
                var createdRenderer = ScriptableObject.CreateInstance<UniversalRendererData>();
                createdRenderer.name = "MF_UniversalRendererData";
                AssetDatabase.CreateAsset(createdRenderer, RendererPath);
                rendererData = createdRenderer;
            }

            if (rendererData == null)
                throw new System.InvalidOperationException(
                    "MF: Could not create a persistent Universal Renderer Data asset.");

            rendererList.arraySize = 1;
            rendererList.GetArrayElementAtIndex(0).objectReferenceValue = rendererData;
            defaultRendererIndex.intValue = 0;
            serializedPipeline.ApplyModifiedPropertiesWithoutUndo();

            EditorUtility.SetDirty(rendererData);
            EditorUtility.SetDirty(pipeline);
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
        }

        // Re-read and validate the serialized reference after saving.
        serializedPipeline.Update();
        rendererList = serializedPipeline.FindProperty("m_RendererDataList");
        defaultRendererIndex = serializedPipeline.FindProperty("m_DefaultRendererIndex");
        if (rendererList == null || defaultRendererIndex == null ||
            rendererList.arraySize == 0 || defaultRendererIndex.intValue < 0 ||
            defaultRendererIndex.intValue >= rendererList.arraySize ||
            rendererList.GetArrayElementAtIndex(defaultRendererIndex.intValue).objectReferenceValue == null)
            throw new System.InvalidOperationException(
                "MF: URP pipeline still has no valid default renderer after initialization.");

        GraphicsSettings.defaultRenderPipeline = pipeline;
        QualitySettings.renderPipeline = pipeline;
        EditorUtility.SetDirty(pipeline);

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
            GraphicsDeviceType.OpenGLES3,
            GraphicsDeviceType.Vulkan
        });

        AssetDatabase.SaveAssets();
        Debug.Log("MF: URP assigned to Graphics and Quality settings. Active pipeline: " + pipeline.name);
    }

    private static void EnsureRuntimeLitMaterial()
    {
        if (!AssetDatabase.IsValidFolder(ResourcesFolder))
            AssetDatabase.CreateFolder("Assets", "Resources");

        Shader litShader = Shader.Find("Universal Render Pipeline/Lit");
        if (litShader == null)
            throw new System.InvalidOperationException(
                "MF: URP/Lit shader is unavailable in the Editor. The Android build is stopped to prevent pink materials.");

        Material material = AssetDatabase.LoadAssetAtPath<Material>(LitMaterialPath);
        if (material == null)
        {
            material = new Material(litShader);
            material.name = "MF_URP_Lit";
            AssetDatabase.CreateAsset(material, LitMaterialPath);
        }
        else if (material.shader != litShader)
        {
            material.shader = litShader;
            EditorUtility.SetDirty(material);
        }

        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();
        Debug.Log("MF: Runtime URP/Lit material is pinned in Resources for Android shader inclusion.");
    }
}
