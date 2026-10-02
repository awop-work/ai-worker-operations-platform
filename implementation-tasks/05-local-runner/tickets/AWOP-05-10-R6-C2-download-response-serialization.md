# AWOP-05-10-R6-C2: Runner配布URLの応答検証を修正する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 親：AWOP-05-10-R6
- 所有Repository：awop-control-plane
- 依存：AWOP-05-10-R6-C0（DONE）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：develop（Control Plane）、main（仕様）

## 目的・再現Evidence

有効な配布Metadataはavailableとなるが、personal-runner-route-serializationのtext(downloadUrl)がスラッシュを拒否し、正規の /runner/awop-runner-0.1.0-darwin-arm64.zip をPERSONAL_RUNNER_RESPONSE_INVALIDにする。Coordinatorが既存Compile出力と合成の空Runner一覧で再現した。利用者のローカル画面は「Runner情報を取得できません」となる。

## Write Scope

- `src/app/api/projects/[projectId]/settings/personal-runner-route-serialization.ts`
- `src/app/api/projects/[projectId]/settings/route-serialization.ts`
- `tests/unit/`

## 修正範囲

既存の相対ZIP URL契約を応答検証が拒否しないように最小修正する。Project全体Settings側も同じ欠陥があれば修正する。URL以外の文字列検証は緩和しない。外部URL・protocol-relative・Traversal・制御文字・backslash等の既存拒否を保持する。DB・認可・CSRF・公開契約・依存・UIを変更しない。C0のMetadata Parserを必要以上に再設計しない。

## 受け入れ条件

- [x] 正規のavailable配布情報をpersonal SettingsとProject Settingsの応答検証が受け入れる
- [x] unavailableの既存応答を保持し、不正URLの拒否を保持する
- [x] 再現をカバーする少数の応答境界テスト・対象型検査・Lint・diff checkに成功する

## Coordinator Handoff

Host標準Control Plane Worktreeの現在Group Branchを使う。C0の受入済み未Commit差分は維持し、本Ticketの追加差分だけをReportする。全体Stage・Commit・Push・他Worktree編集は禁止。既存依存だけを使い、成功済み全体検証を繰り返さない。HTTPと画面はCoordinatorが確認する。

## Coordinator受入

3 Pathの差分を確認。personal応答のURLに通常文字列のslash拒否を適用していた欠陥を修正し、Project応答でもbackslash拒否を明示した。URL以外の検証、DB、認可に変更なし。正常URL・unavailableと危険URLを対象2テストで確認。型検査、対象Lint、Test Compile、diff check成功。Coordinatorが実配布Metadataで旧PERSONAL_RUNNER_RESPONSE_INVALIDの再現を再確認し、修正後はavailableと正しい同一Origin URLの応答変換に成功。利用者による実画面確認とStaging Gateは親に残す。
