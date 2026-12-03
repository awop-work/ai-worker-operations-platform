# review-runtime-composition-gaps-dec03ae 実行Summary

- Task: review-runtime-composition-gaps-dec03ae
- Worker: slot-2
- Attempt: b951da09-8e1e-4f71-8b23-7208c5c83666
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T08:31:24.841Z

## 実行結果

旧26d9455とRust 81a55d6の通常起動を読み取り、主要な構成と常駐処理の既定・条件付き接続を照合した。常駐処理の入口は対応を確認できたが、旧版の全ルート依存とRustの全公開モジュールについて、通常入口からの到達性を網羅的には確認していないため、未接続の完全な一覧とはしない。

## 変更Path

- なし

## 検証

- git show 26d9455 および git show 81a55d6、git grep: 指定コミットの起動入口、構成ルート、ワーカー呼出元を読み取り。Gitは一時キャッシュ作成の警告を出したが、対象ソースの読取りには成功した。実行テストは行っていない。
- docs/migrations/rust/2026-11-30-parity の既存比較を参照: control-plane-startup.tsv、functional-audit.md、findings.md、initial-analysis-claim-and-notification.md、environment-reads.tsvを確認した。

## Findings

- 報告（未検証）: 【起動入口】旧版はsrc/instrumentation.ts:436-460のregisterがNode実行時に既存ownerを使い、なければcreateProductionAuthServerRuntimeOwnerを登録済み設定または空オプションで作成してstartする。Rustはcrates/awop-control-plane/src/main.rs:27-60のmain/runが--serveまたは--local-previewを選び、main.rs:267-270でrouterとlistenerを作る。両者とも設定が妥当であることが起動の前提。
- 報告（未検証）: 【通常構成】旧src/auth/server-production-runtime.ts:929-940, 978-1003, 1026-1042はPrisma、HMAC、Request、内部API検証、Role Permission読取を構成する。Request conversation transportは注入されなければsrc/control-server/request/request-production-composition.ts:632-634で生成される。Rust main.rs:150-173, 189-267はDB・Safety pools、Intake、Browser、Runner、OAuth、HTTP routerを組み立てる。Rustの--serveは認証設定を必須とし、local-previewは設定に応じて各状態を省略する。
- 報告（未検証）: 【初期解析】旧production rootはproductionInitialAnalysisを有効にし、HTTPSでRunner transportが有効なら旧src/auth/server-runtime-owner.ts:493-527, 689-695がtransport、Baseline Analysis、定期処理を構成する。明示注入は上書き経路であり既定を成立させる必須条件ではない。Rust main.rs:107, 283-288は--serveで自動解析を開始し、previewでは明示フラグが必要。個別の挙動差はspec側docs/migrations/rust/2026-11-30-parity/initial-analysis-claim-and-notification.md:41-49を参照。
- 報告（未検証）: 【Safety】旧src/auth/server-production-runtime.ts:592-620とserver-runtime-owner.ts:646-686はLiveness、Cancel、Resultの3ワーカーを構成する。productionでは7設定が必要で、非productionでは未設定なら省略する。Rust main.rs:107-120, 290-318, 334-339は--serveでLease Expiry、Cancel、Resultを開始し、previewではそれぞれの明示フラグに依存する。既存比較control-plane-startup.tsvは旧Livenessが保存済みHeartbeatも読む一方、RustのLease Expiry workerの対象はLeaseExpiryと記録している。通常のHeartbeat受付・保存自体はRustにもあり、同一視できない。設定検証と初回実行時刻の差はfindings.md:35に記載。
- 報告（未検証）: 【Workflow・Finalizer・Remote Cancel】旧server-runtime-owner.ts:417-440, 642-645, 697-708は永続化可能な場合のFinalizer queue、継続再処理、Remote Cancel起動、Workflow定期復旧を接続する。明示Finalizer transportは優先されるが、永続queueを使う既定経路もある。Rust main.rs:290-325は--serveでRemote Cancel、Finalizer、Workflowの復旧を起動し、previewではフラグ依存。初回処理と待受けの順序はcontrol-plane-startup.tsv、受付停止中のWorkflow復旧差はfindings.md:33を参照。
- 報告（未検証）: 【Artifact】旧server-production-runtime.ts:829-841, 973-976, 1072はvolumeと暗号鍵の設定がない場合、Artifact storageを省略する。Rust main.rs:175-184, 246-249, 327-333, 383-400もstorageは条件付きで、--serveではstorageがあればArtifact recoveryを起動する。previewでは別途明示フラグが必要。Rustのartifact_retentionはlib.rs:12にexportされ、artifact_recovery.rs:303から呼ばれるため、main.rsに直接呼出しがないことだけを未接続の根拠にはできない。旧版のその場の補償との比較はcontrol-plane-startup.tsvとartifact-compensation.tsvにある。
- 報告（未検証）: 【その他の任意構成】旧server-production-runtime.ts:946-966, 1044-1076ではInvite bridge、mail adapter、明示Baseline・Finalizer transport、Artifact、Admission policyなどを条件付きで渡す。Rust main.rs:185-227, 242-264, 404-428ではmail、Admission policy、配布情報、削除ledger、OAuth callbackなどが設定依存。オプションが省略できる事実だけでは機能の移植漏れとは判定できない。
- 報告（未検証）: 【既存の個別比較】Control Planeの初期解析割当、Workflow復旧、Safetyの差はspec側docs/migrations/rust/2026-11-30-parity/findings.md:27-35に記録されている。これは各機能の比較であり、今回、全項目の再現やDB mutationまでの独立検証は行っていない。

## Follow-up

- 旧server-bootstrapの実行時exportとRust lib.rs・HTTP routerの全項目を対応付け、通常入口からDB mutationまでの到達性を確認する。特に保存済みHeartbeatの回収経路は、既存比較の対象範囲と現在の呼出元を個別に照合する。
