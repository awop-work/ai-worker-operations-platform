# decision-review-runner-constructor-emulation 実行Summary

- Task: decision-review-runner-constructor-emulation
- Worker: slot-2
- Attempt: e1cd28a4-b266-4487-a514-41a37a2214e6
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-10-25T13:22:13.577Z

## 実行結果

Completed the current source inventory: 158 owned TypeScript files, with full SHA-256 hashes below. Repeated inventories, including ignored and hidden files, matched. scripts/ is absent. No current owned constructor/prototype emulation was found: no call/new facade, Constructor type, owned-prototype allocation or method installation, setPrototypeOf, Reflect.construct, new.target, or custom hasInstance. The contract's description of production emulation does not match this snapshot. Current PascalCase declarations comprise 18 ordinary state/parser factories and 45 native-Error factories; additional lowercase Error factories are also ordinary functions. Two Object.create sites handle data only. One actual class remains, RunnerDistributionError, recorded separately with a bounded migration proposal. This completes the source review only; tests, runtime compatibility, prior fixture coverage, and implementation success are not claimed. No repository changes, implementation execution, tests, delegation, Git operations, or external connections occurred.

## 変更Path

- なし

## 検証

- rg --files --hidden --no-ignore src distribution packaging -g '*.ts' -g '*.tsx' -g '*.mts' -g '*.cts' -0 | xargs -0 shasum -a 256: 158 files. Repeated full inventories matched exactly. All files are .ts; no .tsx, .mts or .cts files were found.
- rg --files --hidden --no-ignore -g AGENTS.md -g AGENTS.override.md -g CLAUDE.md src distribution packaging .github: No nested guidance found. Runner root guidance and supplied central guidance were considered.
- rg -nU '\bnew\s*(?:<[^;{}]*>\s*)?\(|\babstract\s+new|Object\s*\.\s*setPrototypeOf|Reflect\s*\.\s*construct|Symbol\s*\.\s*hasInstance|new\s*\.\s*target' src distribution packaging -g '*.ts': No matches. Broader constructor, prototype, this, new, instanceof, reflection, property installation and alias searches were also inspected without sampling.
- rg -n 'RunnerDistributionError' src distribution packaging -g '*.ts': Complete direct source consumer set: declaration and construction in distribution/manifest.ts; construction in distribution/local-state.ts; nominal instanceof handling in distribution/verifier.ts.
- cat package.json tsconfig.json tsconfig.test.json: Read configuration only. Source compilation, test compilation and existing command ownership were identified; no command from package scripts was executed.
- cat .github/workflows/ci.yml: Read CI configuration only. Unit, dedicated C2 integration, general integration, build/native and unsigned distribution gates are configured. No CI execution result was obtained.
- test -d scripts: Absent. No scripts/ TypeScript files to inventory.

## Findings

- 報告（未検証）: Evidence boundary: all paths below are repository-relative. SHA256 entries use the stated directory prefix plus each exact filename. The 158-file manifest covers src=154, distribution=3, packaging=1. Tests and native/ were excluded. No Git baseline was inspected, so this report makes no assertion about ownership of existing dirty changes.
- 報告（未検証）: Guidance applied: spec/.agents/skills/{readable-maintainable-code,decision-state-maintainability,awop-typescript,choose-effective-tests}/SKILL.md and relevant change/review, detection/refactoring, input/compile and validation-ownership references. Requirements checked: requirements/05-local-runner.md §§8.3–8.7; requirements/10-deployment-and-quality.md §§18.1–18.3; requirements/13-decisions.md A-09/A-10/A-18 and B-03. These require identity fencing, duplicate-operation protection, reconciliation and cleanup preservation; they do not independently establish a class prohibition. The removal objective comes from this task contract.
- 報告（未検証）: Classification ledger: owned emulation families=0. Construct-signature/call-signature facades=0; mutable Constructor facade types=0; Object.create with an owned constructor prototype=0; prototype method installation=0; Object.setPrototypeOf=0; Reflect.construct=0; new.target/custom hasInstance=0. This conclusion combines whole-scope searches with inspection of matching declarations, allocations, property writes, receivers, imports and nominal consumers; it is not inferred from absence of class syntax.
- 報告（未検証）: Ordinary factory ledger, credentials/transport: src/credentials/keychain-credential-store.ts:172 KeychainCredentialStore(binding, policy=undefined, nativeRunner=createNativeKeychainBridgeRunner()); src/credentials/credential-lifecycle.ts:67 CredentialLifecycle(options); src/transport/transport-session.ts:145 RunnerTransportSession(options); heartbeat-lease.ts:284 RunnerHeartbeatLease(options); transport-session-authority.ts:457 RunnerTransportAuthorityAdapter(options). These allocate per-call lexical state and return an api object, with ReturnType aliases rather than new signatures. Their responsibilities remain credential validation/rotation, session promotion and fencing, lease timers, and bounded authority operations. Internal cross-method calls use api references. No owned instanceof consumer or new construction of these symbols exists in the inspected source.
- 報告（未検証）: Ordinary factory ledger, execution/storage/recovery: src/execution/task-execution-lifecycle.ts:132 TaskExecutionBoundary(options={}); runner-task-ingress.ts:117 RunnerTaskIngress(options); execution-slots-queue.ts:513 RunnerExecutionSlotsQueue(options); src/journal/operation-journal.ts:313 OperationJournal(options); src/repository/task-worktree-lifecycle.ts:111 TaskWorktreeLifecycle(options={}); src/recovery/checkpoint.ts:613 CheckpointStore(options); reconnect-reconcile.ts:121 RunnerReconnectReconciler(options). Each returns an api object over lexical dependencies, maps and workflow state; matching types are ReturnType aliases. Responsibilities include task/process lifecycle, durable ingress, slot admission, journal atomicity, worktree ownership, checkpoint persistence and reconnect/cancel cleanup. TaskWorktreeLifecycle additionally uses taskWorktreeLifecycles WeakSet and taskWorktreeBindingIdByHandle WeakMap, with isTaskWorktreeLifecycle at :503. Those issued-identity registries are independent of prototypes. No constructor migration is needed for these seven factories.
- 報告（未検証）: Ordinary factory ledger, artifacts/installation: src/artifacts/artifact-preview-share.ts:986 ArtifactPreviewShareBoundary(options); artifact-secret-redaction.ts:638 ArtifactSecretRedactionBoundary(options); artifact-secret-scanner.ts:779 ArtifactSecretScannerBoundary(options); artifact-secret-composition.ts:342 ArtifactSecretCompositionAdapter(options); src/installation/launch-agent-plist.ts:260 PlistXmlParser(input); launch-agent.ts:896 LaunchAgentLifecycle(options). All six return api objects with per-call lexical state and ReturnType aliases. They own preview/share consent, redaction candidates, scan/quarantine/send proofs, transport composition, parser position, and installation configuration respectively. Scanner ISSUED_SENDABLE_PROOFS is an existing WeakMap capability check, not constructor identity. Preserve these applied factories; no facade or new/instanceof consumer was found.
- 報告（未検証）: Native-Error ledger: src/tagged-error.ts:4 createTaggedError allocates native Error, assigns supplied own fields and name, and records the Error in module-private errorKinds WeakMap. isTaggedError at :15 requires native Error plus matching issued membership. This is already ordinary-function/native-Error identity, not prototype emulation. Current type aliases express Error plus readonly fields; readonly does not freeze runtime properties. Existing structural Error guards listed separately must not silently be converted to issued-only checks.
- 報告（未検証）: PascalCase Error factories, credentials/execution/artifacts: credential-contract.ts CredentialContractError; keychain-credential-store.ts KeychainCredentialStoreConfigurationError and NativeKeychainBridgeError; runner-registration-state.ts RunnerRegistrationStateError; execution-slots-queue.ts RunnerExecutionSlotsQueueError; runner-availability.ts RunnerAvailabilityError; artifact-preview-share.ts ArtifactPreviewShareError; artifact-secret-redaction.ts ArtifactSecretRedactionError; artifact-secret-scanner.ts ArtifactSecretScannerError; artifact-secret-composition.ts ArtifactSecretCompositionError. Paths resolve under their corresponding inventory directories. All return native tagged Errors and introduce no constructor/prototype facade.
- 報告（未検証）: PascalCase Error factories, remaining tagged owners: src/cancel/{remote-cancel-http.ts RemoteCancelHttpError,remote-cancel-finalizer.ts RemoteCancelFinalizerError}; src/transport/{transport-session-artifact.ts ArtifactSnapshotError,transport-session-contract.ts RunnerTransportError,task-transport-http.ts RunnerTaskTransportHttpError,conversation-transport-http.ts RunnerConversationHttpError}; src/repository/{manual-integration-verification.ts ManualIntegrationVerificationError,repository-identity.ts LocalRepositoryIdentityError,task-worktree-lifecycle-support.ts TaskWorktreeLifecycleError}; src/journal/operation-journal.ts OperationJournalError; src/recovery/{checkpoint.ts CheckpointError,reconnect-reconcile-contract.ts RunnerReconnectReconcileError}; src/initial-analysis/{runner.ts InitialAnalysisRunnerError,generic-git-analyzer.ts InitialAnalysisGitError}; src/installation/{launch-agent.ts LaunchAgentError,installation-lifecycle.ts RunnerInstallError}; src/finalizer/git-finalizer.ts RunnerFinalizerExternalError and RunnerFinalizerError. These are native tagged Error factories, with source guards using the existing issued registry.
- 報告（未検証）: PascalCase Error factories, runtime/security/packaging: src/runtime/{cli.ts RunnerCliError,runner-task-read-defaults.ts RunnerTaskReadDefaultsError,main.ts RunnerInstalledServiceStartupError,runtime-configuration.ts ConfigurationError/RunnerCliProviderConfigurationError/TaskTransportConfigurationError}; src/security/{egress-policy.ts EgressPolicyError,resource-limits.ts ResourceLimitsError,process-isolation.ts ProcessIsolationError,log-redaction.ts LogRedactionError,provider-permission.ts RunnerProviderPermissionError}; packaging/release.ts:1242 RunnerDmgVerificationError. These use native tagged Errors. RunnerDmgVerificationError adds an own, non-enumerable, writable/configurable cause property; it does not install a prototype. Runtime main checks its startup tag directly rather than exposing a constructor guard.
- 報告（未検証）: Existing structural Error factories: src/runtime/cli-task-coordinator.ts RunnerCliTaskCoordinatorError; runner-conversation.ts RunnerConversationError; cli-task-transport.ts RunnerCliTaskHttpError; specification-intent-supervisor.ts SpecificationIntentDecisionError; src/runtime/cli-adapters/cli-adapter-contract.ts CliAdapterError. Their ordinary functions assign name/code, and optional field where applicable, to native Error. Their guards recognize native Error plus accepted codes, rather than issued membership. These five complete the 45 PascalCase Error functions. This review found no constructor emulation in them and proposes no change to their accepted identity semantics.
- 報告（未検証）: Additional lowercase/direct Error producers were included in classification: src/analysis/analysis-draft-transport.ts createAnalyzerDraftTransportError; src/artifacts/artifact-secret-send-retry-support.ts createArtifactSecretSendRetryError; src/initial-analysis/repository-binding.ts createInitialAnalysisRepositoryBindingError; src/repository/git-operation-reconcile-support.ts createGitOperationReconcileError; src/transport/finalizer-transport.ts createRunnerFinalizerTransportError; src/runtime/runner-repository-setup.ts fail issuing RunnerRepositorySetupError. The first four and setup use existing tagged native Errors. Finalizer transport assigns native Error fields and uses issued membership. None emulates construction or inheritance.
- 報告（未検証）: Object.create candidates, both excluded with actual uses: src/journal/operation-journal-storage.ts:47 createDocument allocates Object.create(null) at :50, installs operation-ID data properties, then freezes the dictionary and document. src/transport/transport-session-artifact.ts:36 cloneArtifactSnapshotValue allocates at :84 only after isPlainRecord validation, preserving Object.prototype or null, recursively installing data descriptors and freezing the clone. Its Array/Uint8Array allocations are native. These are data serialization/snapshot responsibilities, with no owned methods, constructor type or nominal instanceof consumer. Preserve null-prototype handling, descriptor rejection, cycle handling and copied byte storage.
- 報告（未検証）: Other property/prototype candidates: Object.prototype reads are plain-record validation or hasOwnProperty calls; Date.prototype.getTime.call appears in credentials/credential-contract.ts:391, credential-validation.ts:67 and artifacts/artifact-preview-share.ts:405. Own-property installations in artifact-secret-scanner, artifact-secret-send-retry-support, journal/operation-journal-contract and transport-session-artifact clone data or carry proofs. task-worktree-lifecycle-support, resource-limit-gate, resource-limit-policy, egress-policy and process-isolation attach own toJSON functions for safe projections. packaging/release attaches Error cause. None installs methods on an owned prototype. __proto__/constructor/prototype string matches in checkpoint/process-isolation are rejected input keys.
- 報告（未検証）: Mutable State candidates are plain records: src/recovery/reconnect-reconcile-contract.ts:539 MutableCleanupState is allocated in reconnect-reconcile.ts:759, retained in its cleanup map and read by reconnect-reconcile-cleanup.ts cleanupSummary/hasCleanupBlock. src/security/process-group.ts:553 StopObservationState is allocated by createStopObservationState at :559 and accumulates known PIDs/failure through one stop transaction. src/security/vm-task-os-boundary.ts:617 NativeVmHostState is allocated at :1053 and retained by child identity in taskByChild WeakMap. None contains a new/call facade or prototype identity. Preserve B-03's four attempts, five-second retries and PAUSED cleanup fence; preserve process observations, VM signals, bounded buffers, authentication and resource release. Other State declarations are readonly records, unions or ports, not constructor backing types.
- 報告（未検証）: Receiver and external-identity exclusions: src/security/vm-task-os-boundary.ts:1442 and :1710 call this.assertTaskStartAllowed from object-literal methods, not constructor instances; detached/rebound calls therefore remain observably receiver-dependent. Existing bind/call/Reflect.apply sites preserve injected port receivers and do not construct objects. External nominal checks are OperationValidationError in transport-session.ts:379/:388, PairingClientError in runtime/cli.ts:827 and TaskContractValidationError in cli-adapters/local-cli-adapter.ts:273; imports resolve to pinned @awop/protocol public entrypoints. Their implementations were not read. Remaining actual new targets are platform built-ins, including node:sqlite DatabaseSync and worker_threads Worker. Comment/prompt text and packaging --eval literals are not owned constructor declarations. No matching native-language constructor literal was found.
- 報告（未検証）: Remaining actual class, separate from emulation: distribution/manifest.ts:88 RunnerDistributionError; SHA256 08d47b45faf5eee74d0da44dd8f03d6870e439852bf24fe37ca3d9cd680a36a4. It owns safe distribution error classification, not mutable workflow state. Inputs are code and optional field; super selects SAFE_ERROR_MESSAGES[code], parameter properties retain code/field, and name is assigned. Current own code/field/name properties are writable/enumerable/configurable despite TypeScript readonly; message/stack retain native Error behavior. Source construction is limited to manifest.ts:148 fail(code,field) and local-state.ts:43 fail(code). verifier.ts:213 uses instanceof to select error.code or the generic input-invalid fallback. No additional in-scope construction, class-type consumer, subclass or nominal guard was found.
- 報告（未検証）: Proposed future write cohort D, not performed: distribution/{manifest.ts,local-state.ts,verifier.ts} only. Replace RunnerDistributionError class with a native-Error data type, ordinary createRunnerDistributionError factory and issued isRunnerDistributionError guard in manifest.ts. Reuse existing src/tagged-error.ts identity machinery rather than adding another framework. Update the two construction sites and verifier's nominal check together. Preserve safe message lookup, own name/code/field presence and descriptors, optional-undefined behavior and verifier fallback. Do not add a class, new signature, constructible alias, compatibility prototype or forwarding export file. Existing state factories, data prototypes and external Protocol identities need no migration cohort.
- 報告（未検証）: Validation ownership for cohort D: implementation owner should inspect its test consumers first, then run npm run typecheck, relevant existing distribution/verification tests and git diff --check. tsconfig.json covers src/distribution/packaging with strict ES2022 NodeNext and relative .js imports. package.json offers test:compile plus unit and integration commands. Current .github/workflows/ci.yml owns test compilation, unit tests, a dedicated C2 reconciliation test, the general integration suite with nonzero/no-failure/no-skip checks, build including native compilation, and unsigned bundle/DMG verification. Signing/notarization evidence remains a release-specific gate. These are configured responsibilities, not reported successful runs.
- 報告（未検証）: Readability/deletion assessment: no orphaned constructor facade, prototype installer or compatibility alias was found in this snapshot. Existing ReturnType aliases describe returned APIs and are not constructible compatibility types. No file split or generic replacement is justified for this inventory. Tests remain deliberately unread; absence of source consumers does not establish absence of fixture, test, dynamic or out-of-scope consumers.
- 報告（未検証）: SHA256 distribution/
  local-state.ts=29a262c7282de82d977d0a8e86251a2ecd93e68f3708067459c508d190838f9d
  manifest.ts=08d47b45faf5eee74d0da44dd8f03d6870e439852bf24fe37ca3d9cd680a36a4
  verifier.ts=1dc053187ce2dee7a71ead7b6c5d5a7ee655bc29e7de59476f822cd47c461717
- 報告（未検証）: SHA256 packaging/
  release.ts=5f1a79f4f7f943f922e2ee592b480b84b6880910d2acacaebb97338b63826f95
- 報告（未検証）: SHA256 src/
  tagged-error.ts=9cc6b180e08ed81a6806a648ebfe610ba7f655a7247ba21dd101f06dfe916e4a
- 報告（未検証）: SHA256 src/analysis/
  analysis-draft-input.ts=19f35b9dac9575babb79117f2a17d43211ad74423768d8ceede59f851d432902
  analysis-draft-message.ts=5520697a8981cbd055e45bfe69e0d19e4060226f94cf91e4ab641a813d223210
  analysis-draft-parser.ts=831dd25c0afd510b715c97047e52beebf03eb0850dc0655af821de3b6b199bf7
  analysis-draft-transport.ts=13f7e50e4a8a6ba6072462fcb87fcb954bcb0a519b0794399f189ac961996c2d
- 報告（未検証）: SHA256 src/artifacts/
  artifact-preview-share.ts=d52de43d873d8253f4edcf234a7cc784686b645e17a661f3298519260c8ad9d9
  artifact-secret-composition.ts=f688573b6568b28a89768671a9bd0345b2691f642a6a31241cf42889be2fb9fd
  artifact-secret-redaction.ts=60dbe8e8070fc85883381390fc1335325b0e2d31e448bdd26e36eb8b6435ff74
  artifact-secret-scanner.ts=b0cc43f6ce72b2408ee1d385184168949352154c228481097f5d28a99d39e571
  artifact-secret-send-retry-support.ts=5503006e29279720cef24351873e4eb2862b87cba4ec1a41fd6dbad0bec0caf2
  artifact-secret-send-retry.ts=c5993f804d57aaeed2b40663b5e0fbcc96a9d9797649c56d42b09a3b35030cca
- 報告（未検証）: SHA256 src/cancel/
  post-revert-confirmation-producer.ts=8ca719f326ffdf42e85e04cee066eeb3ae31ca93fb9846ee1ed676b656cbbd11
  remote-cancel-finalizer.ts=44c4630354660874210a2b09197d1daaa2aec99fbb2c1bd1bb81bb8d46fdecaf
  remote-cancel-http.ts=e8a4a316b972244419c28d4cc962449502c2320d1559c16112c11b7732740131
  remote-cancel-repository-binding-state.ts=773e3c34048469f216842b587f322d65bb8a2143606d0d26796317799fe7261c
  remote-cancel-runtime-state.ts=91bf282aa6a5515704d7f03ceb6e1375bcac139d670e9c38e80ac16b1b697df0
- 報告（未検証）: SHA256 src/credentials/
  credential-contract.ts=3db5bfffe0e4dd96c8ee22c6720e385201db7b36383561a201169267d2d5fc72
  credential-lifecycle-contract.ts=bf818f409959acb8ae685f729748bcc7a909a15b429c88acf170d66481107e36
  credential-lifecycle-state.ts=ac8744ad854b1f90868d121278d8c52a0f4040dceb24940a96ab1b99c883bbcd
  credential-lifecycle.ts=3ec5e93a2aefeec09f18063b27ec3b8e84011d7c89a039f3cf0d99432cd1c4bd
  credential-rotation.ts=564a88e1d70a4db0b7952fb01f4285df32d379a8f94dac9270c3d8f0119e989b
  credential-store.ts=568bccc83d6524fc181dd162b6c0309b812f83e84f015e0940957a38c170deca
  credential-validation.ts=1e09bc939722940c6da76abaac9ed80fd1a78d4d581ff81bca89f1c3e99ba5c0
  keychain-credential-store.ts=14140d0c7e7faf466295be357efd81491cee84ac600fbd0a446e3f0e176c867c
  runner-registration-state.ts=85f25b5bb7ad8c12977267f9da2e276fd5499ad7466186e8d47c15f1ba3a3caa
- 報告（未検証）: SHA256 src/execution/
  execution-slots-queue.ts=40a4aba99dc3cfb45285fc8201d3f5dc5868297d2a4106c1ec6ae7c27ae0b09c
  runner-availability.ts=c52e8dc9b96f4fff46a8b20d36827e87a5ff133b0c78592118e70be926b81af2
  runner-finalizer-ingress.ts=fbfd76930c3e5e7d73c9255ff06150be468defa08ace4af081afe2dd05fd7c5e
  runner-task-ingress-contract.ts=e05be3deb5e8989f07a9c8556bb17a8bfbd9415722a77f4ba848dfc1472ad714
  runner-task-ingress-durable.ts=9ed9257f54b05448f0cbbcdc1239c3c6f14a8574e5d4aba363c7dba3bbae14ed
  runner-task-ingress-identity.ts=966e77284801146476d5a5fa6877dc166e2be2bcdcf16e5fe924b8bcc98f3a68
  runner-task-ingress-parsing.ts=564b510d9df755a4797e63f430330fc3e6e04a8bb5306735aab928d8f4e73f95
  runner-task-ingress.ts=d8fba8650983bc3d7e895333ed5b7db9e1b3f0180abd7798e390bb829203174f
  task-execution-contract.ts=2f34e5b8db7e99431531000bf0dfb85639ca281c7921359e2a695c0a78d236ab
  task-execution-gate-capabilities.ts=843890e671e74cb4133fa627d71b576eb69fc9c21c791fea6759f2196da83412
  task-execution-gate-preparation.ts=731e7570277842ef5999609392af5fad1ef0c1d3f43f9e9542d6aabe4e6796e7
  task-execution-input.ts=53e9a5317fd92c70e7dbec17c349282719155e729d60f320384d56cdf1a5802a
  task-execution-lifecycle.ts=14e5655577cc4fd6265c4243fbb0b86b1da1258b3d92838f54cd954f4b9969d5
  task-execution-process.ts=81f58d3a9218d4653ec78f62405f80f79409b53c025026ea8bb421714534a5ff
  task-execution-provider-permission-input.ts=c3e6dd19c2999e135f3d27e0a61e169ea828b7ba2cf58e67133367a900069395
  task-execution-provider-permission-revocation.ts=9e75412e3ad929b24f401a8ada7e554ee5d40be38e6fc3f878494701ae6d9e5a
  task-execution-scope-input.ts=c04b2f42e85a2835b2e759102391d45c3f41ce4e92e196ce318a4e5f1ffbe7e2
  task-execution-worker-events.ts=233c49f61e4aa59d7279359c883235584c46dfef9366027d7019b091df8bc13c
  task-execution.ts=a4db674a2e7f5fcc9870e94a10c7a2ca911dc33954dacd33be299d86719c003f
- 報告（未検証）: SHA256 src/finalizer/
  git-finalizer.ts=c9d067c737d84c6ca085df986d5ccd0b72a59ba2cf02c28ff6c0d75db91dc1a0
  process-ports.ts=0db7c27885c0cf07a3f07fdeb6bf683e3d0770b9251674791fc7daa39470eb40
  task-worktree-binding.ts=2420acf766e7d8070d1887379b08ab5c3e581277952861d98a528cf03b774476
- 報告（未検証）: SHA256 src/initial-analysis/
  command.ts=a46362f904fac79315fb1f795f4495ed39ae98e09a7d2f19f25cd19089f0f1da
  generic-git-analyzer.ts=2b086f44844f04782f69bc22c735b754898bfb19148297ca29e8a191024cdc83
  repository-binding.ts=341b7f32ed49a685f8b355c226c047e28a576e75966e168217cfc310609cf61a
  result-transport.ts=ab9d1bc2ad362727957aa9ac532be23c4549675c1f17278809eb151b184c2c84
  runner.ts=cac66b50047e1ea91977a3c7f5bdafccd7b022b757d5131ed2cb25fe429448c1
  semantic-supervisor.ts=ddf58cca9be10fe6fdd8ae20e8038ab7978268c68d3690f0c5a8a91d52bb73dd
  static-code-graph-worker.ts=c3b6cda67809470ac8f113fddb71f0b4156794c17c3abd1a1d4f73a6165fd6f5
  static-code-graph.ts=d44807e0e22cbbc9950f80a59a4c3c0dab5a2c2887807b36998c8fc0988b4c63
- 報告（未検証）: SHA256 src/installation/
  installation-lifecycle.ts=4a0f8845b544a9f063b2bec2e17112559292637cdf70802cbb12bbe42186133d
  launch-agent-plist.ts=d3b98e12a3d64dabbf7554379d6834077464e7f0fe6511642eb8a6b202f0ffeb
  launch-agent.ts=f61835e34a3ca91d1054c439b628b3bed025b895e364e403bbf3f41b9c97abe8
  runner-command-registration.ts=98ce6b77ea5bdd77877584e89d622a64d7fb764fd4f916fd8184a60f3625a76c
- 報告（未検証）: SHA256 src/journal/
  operation-journal-contract.ts=c1df6eb60dcf57deb3207a8100048b6b75f79b643fbf984c3533ee6ea7b59c5f
  operation-journal-storage.ts=cfe618f4ab6053b3f14203fbc4d0a763ec82f2737352f8b22acef9cbf7130567
  operation-journal.ts=b47edec62892c94385cbe0c4a188a62defdd14e4268623c621f5b88a200befba
- 報告（未検証）: SHA256 src/recovery/
  checkpoint.ts=74eac21c0a05294cdc586af662a71173b333794e0ac6566e26fcbccc53afdc2e
  reconnect-reconcile-cleanup.ts=d669b87166d62d73002ed7179fefe1e55b7eb90c233918c324977db7f0778263
  reconnect-reconcile-contract.ts=15959fe3ca56c62fb2fe5d326be579a75f83a8feab170edcab4c21d4da45cfc4
  reconnect-reconcile-evidence.ts=b22eb96b011a92d73608467b8c1c24c80101a7f38ea9907ef596a9d4015d07a9
  reconnect-reconcile-input.ts=98be26141260a008e5a8950731277f30e5c1e3648f6606cfda80f025b6ee4dc2
  reconnect-reconcile-journal.ts=33660c120017d70aea3f02b7106dad3a986ebeb111d6e847aa1050b4128753a8
  reconnect-reconcile.ts=d696aa3ae216a53eb4399b76d3af7f9cd75d5ded4e02ca5ebac8415e8e08c9b7
- 報告（未検証）: SHA256 src/repository/
  git-operation-reconcile-support.ts=080afd87394df3ab33253cdc57675f68c85cf7fcc10c67405c1d33b1ae8d2ba7
  git-operation-reconcile.ts=fe35b61352a833209790fc5dbfcde9c5fc3b45029ddbcb1e243280a93a970235
  git-operation-report.ts=6446d494aa5b23819a3722a8f1d8a10fb3169ee47b0a0d4b371a5942b00158af
  manual-integration-verification.ts=adf496442653d70bfe97deb7a92e4d4e5dedfaab97c9aa76853a4846a9e79373
  repository-identity.ts=56df0db65167b164059b2f970da78750a1103d5f480f1a6b245e243edf5098ad
  task-worktree-git.ts=7d2054b3875aa8470f539a8ecac508e908060560d2725ca7f373a949a850e77f
  task-worktree-lifecycle-support.ts=c6f73b4a0da0766e161d5a238608c6e3d00dcfeeb0cb4c93c136f6eae16277d1
  task-worktree-lifecycle.ts=794f17080c25539395e565fe5de3db55f7dbcd94de78fa0221de1ce976f4f372
  task-worktree-path.ts=898120e4990ee3b64fdcaf5bc0e928508315c53579f442e5583f5255821de7b6
- 報告（未検証）: SHA256 src/runtime/
  cli-task-coordinator-lock.ts=d44c147b4a0bbf3856149d6ec64a4bd56ca5ab6ec2a1cc27689fc2f3bd40fb7e
  cli-task-coordinator-state.ts=35eb782ce76cf13138c5ad4f929b15b9cbe7d217091c7f24576cc22d4026d8b5
  cli-task-coordinator.ts=7f2035ee977211542b0c6e09b0cbea632d5e77ff1129cffc057f3d3fb7d8dc3a
  cli-task-finalizer-mailbox.ts=678c03883780c9dcd6ec6404fa2229c8a41ce560fcb412f83bf0d80ba8a20ce4
  cli-task-transport.ts=887ceb0529f805f515d0fe4caebc96ed330cb76b7e172bbc6ef3119866677d31
  cli.ts=3bfe1efc6d4099e9afdaf7c4e628fe959f3a2239ed3219c69aba05e95fff26ae
  conversation-failure-diagnostics.ts=c972ba4054a24cf8f68dfd6a66bcd11c8d1ed6b8aa90279cfc3ea28f7847238a
  finalizer-production-loop.ts=bc1d711d5f719218270b4d41f7b63ea8961e4b681e7f4f611e3717a3a48d5dbc
  health.ts=83faa697618e941e5f654912507378b2acf4e0c2a2cc7792a2cdfb46e145bd98
  initial-analysis-production-loop.ts=32e02dfb298b821f092ecfd2fe0ceefc9243df0589e8aae1ee72570bfd0d5cc1
  installation-composition.ts=69b882812953256f352fc7c9f6dad145a97be866803167814bc1bda34da24be7
  installed-vm-task-boundary.ts=ea804862959e0ef68e21b7415b44fcde7806fa2c4e2bd3f446a511d2098abe66
  main.ts=a0f9d2a0aca31d454c5d9d8ff29adca76c1cd4ef552c9df231f97e73ba38f716
  remote-cancel-loop.ts=7a157bc8909680b30d4264024ef2adfb3a76b69e73720e8c08b0dfdbb3e4e5a4
  remote-cancel-production-host.ts=f0469a8721316d2556913acb414ed3b017f0461f3268183d65a08c135034c508
  request-impact-analysis.ts=d04de0dd96f7fb2eceff2c0178623d84810fbf47185a823931834106f03b3716
  request-intake-conversation.ts=0dff0b4be1443511619e933110cf4395b0e3e7a380f517bfd7322ec9ff7f33fd
  runner-ai-agent-settings.ts=3047212041d4f8088657e5922b44c545432533deed99e4083399c75b30c72f62
  runner-app-uninstall.ts=d737e8dc9ffd2b31f79845c141106f4ef2f2ed5e6b4bb4b38811ba624f0b68e6
  runner-availability-sync.ts=e249b4f96cc48d98e60f5320b8c45788888adfc9a6399fc2ac8e810cf66c4435
  runner-cli-bridge.ts=79be33dfc7d0aaf4b518c35379b17813ee4b5113bacce2a460a3a52f1c14068e
  runner-cli-chat.ts=22c94682f714f57761230e2b2b25ee94706211f3d00ce91ccdd13720bad60a49
  runner-conversation-production-host.ts=27dd26fd43eb5eb931725325edaf3cd7e2be8a8117e9e79e6993eb4c46392fed
  runner-conversation.ts=d0d7fe65c692339852ab5ac18e2d0cbd662a84b628ba32dd415d8bd3f74173fe
  runner-local-control.ts=251e558e971545050d00c20eb495c2d59cbebbe5d11d9f9a4ae59f7906a9be47
  runner-onboarding.ts=4732e882d72bbfc61754cfe4c15d393345c332b0e9b9400fb779082765c96ecb
  runner-repository-setup.ts=d4daaa5fe5c228fc09a5c65ba2c3fc1ef9cbe127a904634c06a00694fb1c5b53
  runner-task-command-defaults.ts=a8a51cc2f2dcb2f5ba2c465e04ffeb2db3a8a13242c24ca1284f073b0814a2a1
  runner-task-interaction.ts=4fb67ac5e4dcc21d2c4406605a0ca4635621fd12f84fffaf324b9aa6bb9396dc
- 報告（未検証）: SHA256 src/runtime/
  runner-task-read-defaults.ts=412462dd027eba1686d7ad26473264b60957aa5d4abab3a2b1cfc5bb26b949dd
  runner-task-watch-cli.ts=ffd9a7e8ae306c2f57026833fa2877f10d7b323caef71c92fe6f1f35cd2e88eb
  runner-task-watch.ts=c168a91e78051df3ecd97a72649995d2685db9458ff11edc702126b5670b3dca
  runtime-configuration.ts=ba56a19dc4f766e3b124064b4f9d7e8d2373b4c6eae4263dc2bfa65ac747c6bc
  specification-intent-conversation.ts=b470f866824bacf667fa3da029bfc830916db6b5c99e8e63dc5fe1256001a181
  specification-intent-review-wire.ts=91e84d377c7d78edc88e11d68c8252909f9e8e747ba1ff98d0a2aa90455053b6
  specification-intent-supervisor.ts=aed6448786565cd233b3b062af12034a36ff1e6097108677b4907a952a4b370d
  task-checkpoint-command.ts=c4e3e333e47f600cb8180fb322afd59311d6fb3459378a693c6054316c57acab
  task-checkpoint-host.ts=bc7741d06dbf7271fcd7aed936d0826f4e8ff0a8e90425edc941af7582f79f3f
  task-workflow-dispatch.ts=c084bb6925e9662e074b73e25b2938ff59c4ad35fd5f292c2a6865b9bba2dca6
  task-workflow-host.ts=147270d85da8b492298258bb5cbe23660f76ecad73cc755f72fb57fc507dbd7e
  task-workflow-results.ts=54cfcfe31899eb8ea89e909d3f7ed482d370febd0fd1d20aca03838625c9c64b
- 報告（未検証）: SHA256 src/runtime/cli-adapters/
  approved-plan-context.ts=1180015bb9e16c71a64f4d274583b3e325287dfb031773c8bbcfd2f1ddae9e5d
  claude-code-cli-adapter.ts=ed081f5d8ae5ea668c8b5a5634bafa5075ef70375f0b920242088ad85b1af9b5
  cli-adapter-contract.ts=914111e8950a4c047b95372d1ce06e802fcdd07d4cb95170f6ac4439de24c7c4
  cli-availability-report.ts=3eeee3b0de6d5bf0ab391bbca756c4411fbbfa35140e5e499016f50c433c824c
  codex-cli-adapter.ts=4450c1e166154df9bb721f73c9ebc2567e028312133eb2f690d9ac38ab2ab9f5
  conversation-path-boundary.ts=20f3741cefcbbbb335a836ccd39727f06677eadae3048ba0cd788dfb8414a4c3
  index.ts=43b6084201168151f27e80b41d05192186c92b2374b7fb402d4920770bf7f7e3
  local-cli-adapter.ts=5ae75b39350b1e6c3846c78b2882728b0059d44520dad762272d63470d69268e
  request-context-workspace.ts=1028270902d88bbd0110bfe67887931dd7d09415f5f30c9c126ca9c0bafac4b4
  runner-owner-cli-composition.ts=e2820a3a15d730174031fd367d27dee5c9992b0eaebeb39ffc02781dccdd57e5
  task-workflow-prompt.ts=8b6ce9699fbc7154635689d5f1232a591f0899fc69fc2e8642b2a517bd39078f
- 報告（未検証）: SHA256 src/security/
  egress-address.ts=59402a8ae7f9e53e367b4ba26e48ded085a85c0723417b7f5f56a5d7a4de16d5
  egress-connection.ts=dd55d7a3566bb921cf3ed9b668ebdecb20b4b6a80b29153df5c16c327c3bddfe
  egress-policy.ts=1a64ef04870ae5639abda97e887d913aa6bf191153f765a8323591a05e38e29f
  log-redaction.ts=bd2d65f9f4eb9872412cefa86876313e5492aa1e76a541c3e4573dd98402ed4c
  process-group.ts=b286b75c090d5d66cc3beb49b82764b891c054e86e9bba807db97372c242a8ba
  process-isolation.ts=4e6a9458a446fc4b556253831266021723a64963e4e573ef3f739499c0c16d44
  provider-permission.ts=716a78969b9badfddeca9a22da90c68f220aeb8f9b2b68e7a09f8ee0b36fca5b
  resource-limit-gate.ts=2d4a23aaa2aa6d078bdc100b495341b732867e7aee332218cea9566e1c51d529
  resource-limit-policy.ts=eedbe8e6499a3b5a99611fb636a83c351bf8003f3d7897be867ee7dd5d0fa16f
  resource-limit-probe.ts=cab616f2f3d0c84a24ebfded0f84b861bff572a74249d4ae67a058e13a3fd4d9
  resource-limits.ts=d269cfd2a0c20e6be9ed2e80410195abf80dbb48ca53c4d6aea693dc87150ca5
  vm-task-os-boundary.ts=0841427098440caef28f63a9b6947b885c2aac5dae57ba2e21079a0a372bc347
- 報告（未検証）: SHA256 src/transport/
  conversation-transport-http.ts=8ce77d5ca3e23747d53824b18ec6124410f43857c3c0724ddd4c0012dd5f0bec
  finalizer-transport.ts=62d0875859c435a67c1a6c5e17a80ce6ddec542a58e3eaca5ca61060bfe1b1db
  heartbeat-lease.ts=fac653f6b90c7b06feab9395679adc35115cb2db32cb86ae8d444ea18c41e384
  task-transport-http.ts=57156bdc641655b6034ecc1f45e105160e7605f2dc5ebc4f4365407d4a342918
  transport-session-artifact.ts=2063e67ea336fb201593d688c7da9a91bc02343cae4018aefc1d1a012c4741ef
  transport-session-authority.ts=883bb31227935ebef8c4eeb7ecedc78b72c19bbfded085c5fc15b799705c6198
  transport-session-contract.ts=9a842cec91ce7065a8b172383d4a15b5fe08e4269ee13b5fa434673f9090c3bd
  transport-session-guards.ts=5bf407fab6d042712a76ef2087780537dfd93f4c35c4610ae9d89a0ebf2fafd9
  transport-session-protocol-compatibility.ts=409bb0c53863c83805358f7f332c0a0fb0603b45ebd94ca45147a05e2ed60843
  transport-session-protocol.ts=907974479d1b2413a2c2d60afce8ba4cb237e4ec457617faca318c666f8e2d26
  transport-session-rotation-store.ts=a116a83c51d2f8ff84f2648b26f331be79193b2f42f0b99c24363f111b0f4c06
  transport-session.ts=b7e94439d88663ce53dd8bbbfd6a6c1fec4c190e7e5aaf0b2143f78ba0b61a3d

## Follow-up

- Before implementing proposed cohort D, inspect tests/** only for RunnerDistributionError and distribution manifest/local-state/verifier consumers. Identify new/instanceof, subclass, constructor/prototype, stack/name/code/field and descriptor assumptions, then select existing tests for parser errors, migration failures and verifier fallback. Those consumers were deliberately not inspected here.
- Fixture writers should separately finish consumer compatibility checks for the 18 state/parser factories and native-Error producers named in this ledger, including any residual test new/instanceof calls, detached receiver expectations, issued identity and existing structural guard behavior. This source review neither substitutes for nor claims that coverage.
