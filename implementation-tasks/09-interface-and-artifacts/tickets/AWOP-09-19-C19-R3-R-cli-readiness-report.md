# AWOP-09-19-C19-R3-R: 初回会話前に連携AI CLIの準備状態を確認して報告

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：cc331eedc8344d5e670939fa88be90f311fef50a
- Integration target：main
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R3、requirements/05-local-runner.mdのAI CLI連携・秘密情報保護、requirements/08-maps.md §13.7
- 依存：AWOP-09-19-C19-R1（DONE）、既存CLI availability report契約

## 目的

設定・認証済みAI CLIが初回会話前から現在のRunner SessionのAVAILABLE entryとして報告され、初期分析の準備確認に使えるようにする。

利用者が選択しているproviderはCodex CLI（2026-10-06回答）。Codexの通常compositionと初回報告を重点確認し、共有adapter契約のClaude Codeを壊さない。

## Write Scope

- `src/runtime/cli-adapters/cli-availability-report.ts`
- `src/runtime/cli-adapters/cli-adapter-contract.ts`
- `src/runtime/cli-adapters/local-cli-adapter.ts`
- `src/runtime/cli-adapters/runner-owner-cli-composition.ts`
- `src/runtime/runner-conversation-production-host.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/runtime/request-intake-conversation.ts`
- `tests/unit/installed-conversation-cli-supervisor.test.ts`
- `tests/unit/awop-09-21-c12/cli-availability-report.test.ts`
- `tests/integration/awop-09-21-c12/cli-availability-report.test.ts`
- `tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts`
- `tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts`

## 対象

- [x] まず通常compositionの初回接続時にreadAvailabilityが未生成となる経路をsynthetic Testで再現し、仮説を確認する。inspect既存能力・wrapper伝搬と会話後の状態更新を追う。
- [x] 原因確認後、現在の設定providerの既存version/auth確認を起動・接続時の報告へ接続する最小修正を行う。推測でAVAILABLEを付けない。

## 受け入れ条件

- [x] 通常installed compositionの初回会話前に、設定されたCLIが認証確認に成功した場合にAVAILABLE entryを現在Sessionへ報告する。両providerを推測でAVAILABLEにしない。
- [x] 未設定、未インストール、未認証、確認失敗を安全な既存status/reasonへ写像する。CLI確認で会話・解析やProvider APIへの実AI通信を開始しない。auth出力・秘密値・Pathを報告に含めない。
- [x] 再接続で旧Session／Generationへ報告しない。同一Sessionの重複抑止、会話実行後の認証変化報告、stopと並行状態の既存安全条件を保持する。遅延・例外時に接続を恒久停止しない。
- [x] 変更境界に対応するsynthetic Unit／Integration、typecheck、git diff --checkが成功。既存Lint入口がある場合は対象Lintも実行し、未設定ならその事実を記録して新たな依存を追加しない。通常production wiringを含むTestを使い、adapter単体成功だけで完了しない。

## 検証と制約

ServerのreadAnalysisCliProvidersは現在Session／Generation、Credentialと唯一のAVAILABLEを確認する。Serverの認証Gate・Provider権限・DBを弱めない。実CLI起動、実AI、認証ファイル／環境の秘密値読取、外部接続、Installed Appの再起動・署名・Version bump・配布・Commit/Push・通常checkout反映は行わずsynthetic process/auth fixtureを使う。

既存Group Headは上記Base。`tests/integration/awop-12-05-runner-faults.test.ts`のdirty差分はR77-R所有であり触れない。R77-R予約Scopeと本Scopeは非重複。Reportには再現、原因、実差分、局所検証、インストール済みRunnerには未反映という制約を明示する。未公開内部wrapperには不要な互換layerを追加しない。Scope外の原因が必要なら最小PathとEvidenceを返し、CoordinatorがScopeを更新する。

## attempt-01回収とretry

実差分9ファイルを確認しpartial Reportを回収。修正前の通常compositionでauth probe 0回、修正後は対象27件成功・失敗0・skip0、typecheck/test compile/diff check成功。今回の本来の動作変更によりC11 integration 1件の初回UNKNOWN期待がAVAILABLEとなり失敗した。上記C11 TestだけをScope追加し、初回AVAILABLE、以後同一snapshotの重複抑止、会話後の認証変化に整合する件数・indexを最小修正して再実行する。assertionを削らず公開動作を確認する。ScopeはR77-Rと非重複。

package.jsonにLint Commandがなく、linter設定／依存もないことをCoordinatorが確認。新規Lint導入は対象外であり、Lint未設定という制約を記録してtypecheckとdiff checkを用いる。既に成功した27件はSourceが変わらないなら繰返さない。必要なTest compileと変更C11 suiteを実行し、全体回帰は統合Gateへ委譲できる。実装Sourceの変更は新たな不具合Evidenceがある場合だけ行う。

retry開始時のHeadは同時進行R77-RのTest Commit `f0557ee99a16fc938c9464c2a03bbaebfc2943e9`へ進んでいる。対象外Test差分が所有者によりCommit済みであり、本Ticketの変更9ファイルは保持されている。Commitを戻さずこのSnapshotを使用する。

回収時にReportのchanged_pathsのinstalled supervisor Pathが誤ってcli-adapters配下になっていたため、Coordinatorが実Git差分の`src/runtime/runner-conversation-production-host.ts`に一致するようReportのPathだけを訂正した。成果・outcome・検証記録は変更していない。

## Coordinator最終受入Evidence

attempt-02のcompleted Reportを回収し実差分10ファイルと照合。Source5ファイルは初回snapshot未生成の原因を解消する接続、既存inspectの停止・期限・並行実行とauth分類だけ。既存ServerのSession/Generation/CredentialによるAVAILABLE読取と開始Gateは変更なし。改修前のauth probe 0回という再現を確認し、改修後の通常installed compositionでCodex/Claude Codeそれぞれ設定providerだけがAVAILABLE、再接続時のSession更新、会話時の認証失効が報告されるTestを確認した。

Workerの対象27件（fail0/skip0）、retryのC11結合6件（fail0/cancel0/skip0）、typecheck/test compile/diff check成功。Coordinatorも最終compiled C12 integrationを実行して2成功・失敗0・skip0を確認し、両providerの初回認証probeが実行されることを独立確認した。C11はassertionを保持した期待値修正だけ。Runtime Sourceはretryで不変。認証情報・Path非送信、停止・遅延auth破棄・旧Session報告拒否の否定系を確認した。既存責務内の小変更で不要Layer/依存・別の互換経路なし。Lintは未設定、全体Build/Testは統合Gateへ委譲。実CLI認証・Installed App更新・通常checkout反映・配布・Commit/Pushは未実施。
