# AWOP-05-10-R58: 配布Runnerの自己登録解除を統合・検証

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：557db1b51e6ab8f74e0c178a972464fa72b4502a
- Integration target：develop
- 優先度：P1
- 見積もり：2人日
- 対応要件：requirements/05-local-runner.md §8.2、R42／R43固定Contract
- 依存：AWOP-05-10-R42（DONE）、AWOP-05-10-R43（DONE）、AWOP-05-10-R44（DONE）、AWOP-05-10-R57（DONE）

## 目的・原因

利用者が0.1.26をアンインストールしてもWeb登録が残る。通常Runnerのrunner-app-uninstall.tsにはserverPort.revokeRunnerがfalseを返す旧実装が残り、R43の修正を含まない通常Sourceから0.1.26を配布した。Groupには受入済みR43実装が存在する。製品仕様の追加ではなく、既存の自己登録解除・失敗時保持・再試行を通常Sourceと配布物へ正しく統合する。

## Write Scope・実行方法

- `dist/uninstall-fix-release/`（Git対象外、通常Sourceとの統合staging、局所適用patch、unsigned 0.1.27、検証manifest）
- 新たな製品修正が必要ならReportへ具体的な不足Scopeを返す。Group既存Source、package／lockと他者差分を変更しない。

通常Runner Checkoutを読み取り、Git対象外stagingへコピーして、受入済みR43差分を最小統合する。通常CheckoutはWorkerが変更しない。通常Sourceは仕様Repositoryの兄弟`awop-runner`。R57のstagingは現配布0.1.26の比較基準として使える。Groupの全Sourceを上書きコピーして、通常のTask監視／会話修正を消してはならない。必要なSource／Native／Test／文書の具体的な差分を列挙し、通常用局所patchと追加ファイルを引き渡す。R43対象のinstallation lifecycle・remote HTTP・Nativeには通常の後続修正があるため既存の差分を必ず保持する。

TypeScript型検査、Build、Native Build、自己解除・失敗保持・再試行・Applications削除の既存局所Testを統合stagingで実行。現在の旧Sourceでは解除のTestが失敗することを示し、統合後の成功を確認する。0.1.27への変更はstaging package／lockのVersionのみ。固定Nodeはacceptance-artifacts/AWOP-05-10-R15/inputs/node。unsignedの実体とchecksumを引き渡す。

Control Planeの通常Checkoutを必要範囲で読み取り、R42のunregister Route／Production依存／認証と一覧除外の接続を確認する。サーバー側の欠落を発見した場合は推測で修正せず、具体的なEvidenceを返す。Credential・Keychain・実ユーザーData・Applications・ネットワーク・署名公証・通常Checkout変更・Commit／Push・Agent Session操作は禁止。

## 受け入れ条件

- [x] 旧通常SourceでWeb登録解除を行わないことを再現し、受入済みR43を必要な全依存とともに統合する
- [x] 204解除確認後だけLocal削除、失敗時App／Credential／Binding保持、応答紛失・部分削除再試行を検証する
- [x] Task監視、会話cwd／Codex read-only、Repository設定、手動停止意図等の後続差分を保持し、通常Sourceへ最小patchを引き渡す
- [x] 統合型・Build・Native・局所Test・unsigned配布検証成功。最終bundleの自己解除経路を実行して確認し、ソースhash比較だけで完了にしない
- [x] Coordinatorが通常起動元へ反映し、R44の実API／専用DB結合を最終統合Snapshotで確認する

## 最終配布Gate

署名新版の生成・外部送信・Mac更新／ローカル公開はCoordinatorが別工程として扱う。今回Workerは未署名生成まで。利用者が既に消したRunnerを勝手に復活・再登録しない。旧Appや登録の削除を回帰テスト代わりに実行しない。実ユーザー登録の残存と実アプリ削除済み状態はCoordinatorが読み取り確認する。既存実装の統合に不足がないことを確認後、具体的な署名成果物で外部操作の承認を得る。

## READY確認

依存DONE、Group Branch／Baseと通常旧処理を確認済み。Worker全員IDLE、Git対象外staging以外に書かず他者差分と競合しない。固定自己解除Contractを使い、新Decision／外部操作はない。実DB検証はCoordinatorが専用awop_testで補完し、開発DBをResetしない。

## attempt-01 follow-up

Report and patch reviewed and collected. Unsigned DMG is not required by this Ticket: verified App plus recovery ZIP are sufficient for the Worker handoff. Coordinator owns signed DMG and final DB acceptance. Preserve the existing artifact; independently confirm source/bundle hashes, later-feature preservation and patch applicability, then return completed evidence without repeating passed broad checks or editing the ordinary checkout. Formal Ticket remains IN_PROGRESS until Coordinator acceptance.

## Coordinator integration evidence

Reviewed attempt-01 patch and preserved unsigned ZIP and manifest in acceptance-artifacts/AWOP-05-10-R58/unsigned. Independently verified 203 distribution entries, relative launcher symlink, ZIP hash, unchanged ordinary-source files and patch applicability. Backed up changed ordinary files before applying the scoped patch. Ordinary Runner typecheck and diff check passed. R44 real API / dedicated awop_test integration against the final staged Runner: 4 passed, 0 failed, 0 skipped; fixture cleanup succeeded. Initial harness loader path error was corrected to the existing Control Plane loader; no product fix was needed. Waiting for completed Worker handoff, then final acceptance. External signing/notarization and local distribution are separate, and the user-uninstalled app must not be reinstalled without request.

## attempt-02 review

Collected partial report. The embedded Resources/RELEASE-MANIFEST.json values are intentionally prepared as signed=true/notarized=true by packaging/release.ts buildRunnerDistribution (lines 886-889); prepareRunnerAppDistribution uses this embedded manifest for the post-signing App install envelope. Actual signature/notarization is independently enforced by verifyRunnerDistribution(requireSigned=true), codesign and Gatekeeper; the outer envelope remains false until successful notarization. Do not alter this existing generator behavior or rebuild identical artifacts on this basis. Inspect those actual paths and return completed evidence if there is no concrete verification failure. Unsigned original stays preserved. Coordinator verified R44 final DB integration 4/4 and ordinary source typecheck/diff. User explicitly approved Apple signing/notarization and local download publication of 0.1.27, without reinstalling the uninstalled App.

## Coordinator final acceptance and local publication (2026-10-04)

attempt-03 completed report reviewed and collected; no additional Source changes. All five AC verified against the integrated ordinary Source and final bundle. User approved Apple signing/notarization and local distribution of 0.1.27. Signing, notarization, requireSigned distribution/DMG verification succeeded. Published DMG and metadata are version 0.1.27; checksum independently matched: `b4fa483884323deac8df13ded23c1d09f135285659096c43fb2c4b99fa0e3d6f`. Signed original and DMG are retained in acceptance-artifacts/AWOP-05-10-R58/signed. The uninstalled Applications App remains absent. No user registration was recreated or removed, no staging/production publication, no commit/push. Local development servers were not listening at publication, so the updated download metadata will be loaded on the next make dev startup; disk publication verified, HTTP download not rechecked with stopped servers. Previously orphaned user registration requires a separate authorized removal; do not claim that publishing repaired existing user data.
