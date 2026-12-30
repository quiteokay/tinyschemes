# Writes the Xcode project file. Only needed after a change here: python3 ios/tools/project.py. Swift files in TinySchemes/ belong to the project by themselves
base='''ALWAYS_SEARCH_USER_PATHS = NO;
				CLANG_ENABLE_MODULES = YES;
				COPY_PHASE_STRIP = NO;
				ENABLE_USER_SCRIPT_SANDBOXING = YES;
				IPHONEOS_DEPLOYMENT_TARGET = 17.0;
				LOCALIZATION_PREFERS_STRING_CATALOGS = YES;
				SDKROOT = iphoneos;
				'''
dbg=base+'''DEBUG_INFORMATION_FORMAT = dwarf;
				ENABLE_TESTABILITY = YES;
				GCC_OPTIMIZATION_LEVEL = 0;
				ONLY_ACTIVE_ARCH = YES;
				SWIFT_ACTIVE_COMPILATION_CONDITIONS = "DEBUG $(inherited)";
				SWIFT_OPTIMIZATION_LEVEL = "-Onone";'''
rel=base+'''DEBUG_INFORMATION_FORMAT = "dwarf-with-dsym";
				SWIFT_COMPILATION_MODE = wholemodule;
				VALIDATE_PRODUCT = YES;'''
tgt='''ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;
				ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME = AccentColor;
				CODE_SIGN_ENTITLEMENTS = TinySchemes.entitlements;
				CODE_SIGN_STYLE = Automatic;
				CURRENT_PROJECT_VERSION = 1;
				ENABLE_PREVIEWS = YES;
				GENERATE_INFOPLIST_FILE = YES;
				INFOPLIST_FILE = Info.plist;
				INFOPLIST_KEY_CFBundleDisplayName = TinySchemes;
				INFOPLIST_KEY_LSApplicationCategoryType = "public.app-category.games";
				INFOPLIST_KEY_UIApplicationSceneManifest_Generation = YES;
				INFOPLIST_KEY_UIApplicationSupportsIndirectInputEvents = YES;
				INFOPLIST_KEY_UISupportedInterfaceOrientations_iPad = "UIInterfaceOrientationPortrait UIInterfaceOrientationPortraitUpsideDown UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight";
				INFOPLIST_KEY_UISupportedInterfaceOrientations_iPhone = "UIInterfaceOrientationPortrait UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight";
				INFOPLIST_KEY_UIUserInterfaceStyle = Light;
				LD_RUNPATH_SEARCH_PATHS = (
					"$(inherited)",
					"@executable_path/Frameworks",
				);
				MARKETING_VERSION = 1.0;
				PRODUCT_BUNDLE_IDENTIFIER = com.tinyschemes.app;
				PRODUCT_NAME = "$(TARGET_NAME)";
				SUPPORTED_PLATFORMS = "iphoneos iphonesimulator";
				SUPPORTS_MACCATALYST = NO;
				SWIFT_EMIT_LOC_STRINGS = YES;
				SWIFT_VERSION = 5.0;
				TARGETED_DEVICE_FAMILY = "1,2";'''
I=lambda n:'71AE5C0000000000000000%02X'%n
cfg=lambda i,name,s:f'''		{I(i)} /* {name} */ = {{
			isa = XCBuildConfiguration;
			buildSettings = {{
				{s}
			}};
			name = {name};
		}};
'''
lst=lambda i,what,a,b:f'''		{I(i)} /* Build configuration list for {what} */ = {{
			isa = XCConfigurationList;
			buildConfigurations = (
				{I(a)} /* Debug */,
				{I(b)} /* Release */,
			);
			defaultConfigurationIsVisible = 0;
			defaultConfigurationName = Release;
		}};
'''
phase=lambda i,k,files='':f'''/* Begin PBX{k}BuildPhase section */
		{I(i)} /* {k} */ = {{
			isa = PBX{k}BuildPhase;
			buildActionMask = 2147483647;
			files = (
{files}			);
			runOnlyForDeploymentPostprocessing = 0;
		}};
/* End PBX{k}BuildPhase section */

'''
WEB=f'\t\t\t\t{I(20)} /* Web in Resources */,\n'
s=f'''// !$*UTF8*$!
{{
	archiveVersion = 1;
	classes = {{
	}};
	objectVersion = 77;
	objects = {{

/* Begin PBXBuildFile section */
		{I(20)} /* Web in Resources */ = {{isa = PBXBuildFile; fileRef = {I(19)} /* Web */; }};
/* End PBXBuildFile section */

/* Begin PBXFileReference section */
		{I(3)} /* TinySchemes.app */ = {{isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = TinySchemes.app; sourceTree = BUILT_PRODUCTS_DIR; }};
		{I(4)} /* Info.plist */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = Info.plist; sourceTree = "<group>"; }};
		{I(5)} /* TinySchemes.entitlements */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.entitlements; path = TinySchemes.entitlements; sourceTree = "<group>"; }};
		{I(19)} /* Web */ = {{isa = PBXFileReference; lastKnownFileType = folder; path = Web; sourceTree = "<group>"; }};
/* End PBXFileReference section */

/* Begin PBXFileSystemSynchronizedRootGroup section */
		{I(18)} /* Fonts */ = {{
			isa = PBXFileSystemSynchronizedRootGroup;
			path = Fonts;
			sourceTree = "<group>";
		}};
		{I(6)} /* TinySchemes */ = {{
			isa = PBXFileSystemSynchronizedRootGroup;
			path = TinySchemes;
			sourceTree = "<group>";
		}};
/* End PBXFileSystemSynchronizedRootGroup section */

{phase(7,'Frameworks')}/* Begin PBXGroup section */
		{I(1)} = {{
			isa = PBXGroup;
			children = (
				{I(6)} /* TinySchemes */,
				{I(18)} /* Fonts */,
				{I(19)} /* Web */,
				{I(4)} /* Info.plist */,
				{I(5)} /* TinySchemes.entitlements */,
				{I(2)} /* Products */,
			);
			sourceTree = "<group>";
		}};
		{I(2)} /* Products */ = {{
			isa = PBXGroup;
			children = (
				{I(3)} /* TinySchemes.app */,
			);
			name = Products;
			sourceTree = "<group>";
		}};
/* End PBXGroup section */

/* Begin PBXNativeTarget section */
		{I(8)} /* TinySchemes */ = {{
			isa = PBXNativeTarget;
			buildConfigurationList = {I(14)} /* Build configuration list for PBXNativeTarget "TinySchemes" */;
			buildPhases = (
				{I(10)} /* Sources */,
				{I(7)} /* Frameworks */,
				{I(9)} /* Resources */,
			);
			buildRules = (
			);
			dependencies = (
			);
			fileSystemSynchronizedGroups = (
				{I(6)} /* TinySchemes */,
				{I(18)} /* Fonts */,
			);
			name = TinySchemes;
			packageProductDependencies = (
			);
			productName = TinySchemes;
			productReference = {I(3)} /* TinySchemes.app */;
			productType = "com.apple.product-type.application";
		}};
/* End PBXNativeTarget section */

/* Begin PBXProject section */
		{I(11)} /* Project object */ = {{
			isa = PBXProject;
			attributes = {{
				BuildIndependentTargetsInParallel = 1;
				LastSwiftUpdateCheck = 2600;
				LastUpgradeCheck = 2600;
				TargetAttributes = {{
					{I(8)} = {{
						CreatedOnToolsVersion = 26.0;
					}};
				}};
			}};
			buildConfigurationList = {I(17)} /* Build configuration list for PBXProject "TinySchemes" */;
			developmentRegion = en;
			hasScannedForEncodings = 0;
			knownRegions = (
				en,
				Base,
				de,
				es,
				"zh-Hans",
				ar,
			);
			mainGroup = {I(1)};
			minimizedProjectReferenceProxies = 1;
			preferredProjectObjectVersion = 77;
			productRefGroup = {I(2)} /* Products */;
			projectDirPath = "";
			projectRoot = "";
			targets = (
				{I(8)} /* TinySchemes */,
			);
		}};
/* End PBXProject section */

{phase(9,'Resources',WEB)}{phase(10,'Sources')}/* Begin XCBuildConfiguration section */
{cfg(12,'Debug',tgt)}{cfg(13,'Release',tgt)}{cfg(15,'Debug',dbg)}{cfg(16,'Release',rel)}/* End XCBuildConfiguration section */

/* Begin XCConfigurationList section */
{lst(14,'PBXNativeTarget "TinySchemes"',12,13)}{lst(17,'PBXProject "TinySchemes"',15,16)}/* End XCConfigurationList section */
	}};
	rootObject = {I(11)} /* Project object */;
}}
'''
open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../TinySchemes.xcodeproj/project.pbxproj','w').write(s)
