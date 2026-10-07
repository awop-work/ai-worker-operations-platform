# AWOP-09-19-C19-R3: 連携済みAI CLIの初期分析準備確認と利用量表示の削除

- 状態：DONE
- Group Branch：coordination/runner-setup-copy-20261002
- 優先度：P1
- 見積もり：1.5人日
- 対応要件：利用者の2026-10-06修正依頼、requirements/05-local-runner.mdのAI CLI連携・秘密情報保護、requirements/08-maps.md §13.7、requirements/09-interface-and-artifacts.md §14.3
- 依存：AWOP-09-19-C19-R1（DONE）、AWOP-05-10-R75（DONE）

## 目的

選択したRunnerの設定・認証済みAI CLIを会話実行前から正しく報告し、プロジェクト構成のAI利用量表示を削除する。

## 子Ticket

- [Runner](AWOP-09-19-C19-R3-R-cli-readiness-report.md)：起動・接続時のCLI準備確認と報告。
- [Web](AWOP-09-19-C19-R3-W-remove-ai-usage.md)：主画面と開始確認からAI利用量を削除。

## 受け入れ条件

- [x] Runnerの通常compositionで設定・認証確認済みCLIを最初の会話前にAVAILABLEとして現在のSessionへ報告する。未設定・未認証・確認失敗・旧Sessionは成功と扱わない。
- [x] プロジェクト構成の開始条件、開始確認の項目・説明・確認checkboxにAI利用量を表示しない。対象Repository・Branch・実行者・読み取り専用・明示開始は保持する。
- [x] 子の実差分と局所検証を確認し、既存ServerのSession／Generation／Owner検証とAI開始条件を迂回していないことを確認する。

## 調査とGate

Serverは現在のSessionに結び付く唯一のAVAILABLE entryだけを初期分析の開始条件に使う。Runner reporterはreadAvailabilityのキャッシュを読むが、通常installed supervisorにinspectが公開されず、最初の会話前には確認結果が未生成となる経路がある。子Runnerでproduction compositionを通す再現と原因確認を行った。インストール済みアプリの実際の認証設定・結果は未確認。

CoordinatorがInstalled AppのInfo.plistを読み取り、Version 0.1.33を確認した。bundle内のcompiled installed supervisorとreporterにも同じreadAvailabilityのみの接続が残る。設定されたprovider・認証そのものは未確認であり、認証成功をこの調査から推定しない。

全固定WorkerはIDLE。仕様BranchとRuntime所有RepositoryのGroup Branchは対応済み。R77-Rの残るdirty Test、R77-CのCI/Test差分と本修正は非重複。既存のdirty差分を保存し、Branch切替・reset・commit/push・GitHub・実AI・署名配布・インストール済みRunnerの再起動を行わない。今回の依頼はローカル修正と検証であり、配布・通常checkout反映は別の明示指示を要する。

## Coordinator統合受入

子R3-W/R3-RのReport、Web3ファイル・Runner10ファイルの実差分、全ACを照合。Runnerで修正前の初回auth probe 0回を再現し、修正後の27件＋C11結合6件成功、型検査・compile成功。Coordinatorの最終C12結合2件も成功。Webは関連20件／全体64件、型検査・対象Lint成功。両Repoと仕様のdiff check成功。Serverの公開report contract・Session/Generation/Owner/Credential確認と開始再検証は不変であり、DB/Migration変更なし。

Wave末尾の構造レビューは現Group Snapshot（Web Head `1f0c3c3e7cba1075967c46debb9dc1a595dcf162`＋3ファイル、Runner Head `f0557ee99a16fc938c9464c2a03bbaebfc2943e9`＋10ファイル）を対象に実施。確認・報告は既存adapter/supervisor/reporter内、表示削除は既存Component内で完結。不要なLayer・依存・機能追加や異なるData所有者への責務移動なし。安全停止・未知状態・期限・認証と送信時Session照合を保持し、構造Follow-up不要。

成果は既存Group Worktreeの未Commit差分。Installed Runner 0.1.33とmake devの通常checkoutは未更新であり、現在の実機画面の認識問題解消はまだ未確認。実AI・署名配布・GitHub操作・Commit/Pushは行っていない。Runner全体Build/Testと実ブラウザは最終反映時のGateへ残す。

## 利用者の反映指示への追補

2026-10-06「反映してください」により、受入済み限定patchの適用check後、通常Web develop Head588d4b7とRunner main Head2a19c55から各`local/cli-readiness-r3-20261006`を作成してWeb3／Runner10ファイルだけ反映した。未Commitで他Groupの差分は含めていない。両Repoのtypecheck/diff check成功。通常Webの既存test60件とProject Maps render/interaction20件成功。Installed App0.1.33への更新準備は[R3-D](AWOP-09-19-C19-R3-D-local-reflection.md)へ引継ぎ、アプリ反映完了・実機CLI認証成功はまだ主張しない。

反映先の追加Gate確認：通常Webの対象3ファイルLint成功。通常RunnerのTypeScript compile成功、unit712件中711成功／0失敗／1 skip（署名済みdisposable Appの実macOS Trash検証は設定未提供）、production CLI composition/report結合8件成功／0 skip。compiled通常RunnerにもinspectAndReport接続を反映済み。Commit/Push・実AI・認証ファイルの読取は行っていない。

R3-Dの受入後、0.1.34の署名・Apple公証・DMG生成、既存compositionによる公式update、ApplicationsのApp置換、既存Native起動操作による接続再開まで完了。Installed/current/Appはいずれも0.1.34、署名・公証済みmanifestと置換後strict/deep signature検証成功。登録完了のNative表示を保持。実AIを送らず、実Web画面のAVAILABLE表示は未確認とする。実体/checksum/rollbackはR3-Dに記録。
