# AWOP-05-10-R7-C0: App初回設定と既存Runtime接続

- 状態：DONE
- Group Branch：coordination/awop-runner-download-20261001
- 優先度：P1
- 対応要件：requirements/05-local-runner.md 8.1・8.2、今回の利用者依頼
- 見積もり：2.5人日
- 親：AWOP-05-10-R7
- 所有Repository：awop-runner
- 依存：既存AWOP-05-02／05-10／05-11-PR3契約、R7親の固定API契約

## 目的

無引数App起動をservice直行から可視の初回設定へ変更する。Appから既存signed installと登録操作へ接続し、Terminalの手入力を不要にする。HTTPS Server URLとWeb発行のPairing Codeを画面で受ける。Codeをprocess argv、永続File、Logへ残さず、必要なら内部stdinのtyped boundaryで既存register処理へ渡す。成功時は既存User LaunchAgentのserviceを開始し、登録・接続状態を区別して表示する。既存Installから起動した場合は再installしない。未登録serviceの無限再起動を作らず、setupに戻る。明示service引数は既存Task／Conversation Runtimeを維持し、Codexなどの起動を新規実装し直さない。新規依存・PKG・自動更新は追加しない。DMG配布は追加決定によりC3が担当し、本Ticketの成果から接続する。NativeソースはSwift、Tooling/TestはTypeScript。

Versionは次の未使用0.1.6。配布BuildがAppKit UIとCLI／service経路を含むことを確認。既存署名・公証・Keychain境界を維持し、未署名のAppを正式配布しない。署名やHOMEへのinstallはCoordinator Gate。必要な最小テスト、Swift compile、TypeScript型検査、Bundle検証まで担当。成功済みの全面テストを繰り返さない。

## Write Scope

- `native/runner-host.swift`
- `native/runner-onboarding.swift`
- `src/runtime/main.ts`
- `src/runtime/cli.ts`
- `src/runtime/runner-onboarding.ts`
- `src/installation/installation-lifecycle.ts`
- `src/installation/launch-agent.ts`
- `packaging/release.ts`
- `package.json`
- `package-lock.json`
- `README.md`
- `docs/dev/runner-distribution.md`
- `tests/unit/runner-release-entrypoint.test.ts`
- `tests/unit/awop-05-08-runner-installation-lifecycle.test.ts`
- `tests/unit/awop-05-10-r7-app-onboarding.test.ts`

## 受け入れ条件

- [ ] 親の担当成果と固定契約を実装し、必要な正常・拒否動作が成立
- [ ] 必要最小限の対象Test／型検査／diff確認に成功し、未検証Gateを明示
- [ ] 既存受入成果と他者差分を保持し、Scope外変更がない

## 制約・Handoff

実行先は既存GroupのWorker Worktree。既存の未Commit差分はR6／02-12の受入済み成果であり、変更を巻き戻さない。Commit・正式Ticket／Summary変更・外部取得・Apple送信・利用者HOME／Stagingの変更は禁止。CoordinatorがReportと実差分を回収する。追加Write Scopeが必要なら理由と最小PathをReportする。親Ticketを読むこと。

## attempt 1回収後の再開

TypeScript登録境界と登録後service開始の差分・27件成功を確認。CoordinatorでloadTicket→mapTicketWriteScopeを実行しnative/runner-host.swift、native/runner-onboarding.swift、packaging/release.tsが正式Scopeに含まれることを確認済み。未完成AppKit画面・既存Install判定・配布Buildを続ける。Host Promptの旧Scopeだけを根拠に停止せず現在の正式Ticketと実行target_write_scopeを照合する。DMGはC3の後続作業でありC0で作成しないが、ApplicationsへコピーしたApp単体から初回設定を開ける入力構成を保つ。成功済みの27件を同Snapshotで繰り返さず、追加Nativeと接続変更に絞って検証する。

## attempt 2最終差分確認後の限定修正

AppKitとBundle局所検証23件成功を確認したが、native/runner-onboarding.swiftの登録済みbranchはLaunchAgent未ロードでも全操作を隠し、起動だけで利用を再開できない。登録済みならCode再入力/再installを要求せず、既存署名InstallのserviceをAppから開始/再開する操作を表示し、結果と失敗を可視化する。再起動不能をWeb確認だけで済ませない。既存startInstalledRunnerServiceへ内部経路を追加する最小修正とする。registeredだけでConnection成功とは判定しないので登録成功後button.titleのConnectedをRegistered等へ変更する。runRunnerInstalledService失敗の既存手動install/register/kickstart案内もApp初回設定/起動へ揃える。Scope内のNative/runtimeと実際の再開境界の最小確認だけ行い、23件全面の再実行や別Agent Runtime追加は不要。C3はこの受入後に進める。

## Coordinator局所受入

attempt 3のNative/runtime/Installation差分を確認。登録済みAppは再入力・再installせずservice開始/再開を提示し、登録成功とConnection未確認を区別する。起動失敗案内はApp操作へ統一。対象15件成功、型検査、Swift typecheck、Build、0.1.6 unsigned Bundle検証、diff検査を確認。実署名/公証・実HOME登録・実接続は親の統合Gateとして保持し、この局所受入で正式配布成功とはしない。
