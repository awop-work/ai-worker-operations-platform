# AWOP-05-10-R9: Runnerメニューをステータスと導入手順に整理

- 状態：DONE
- Group Branch：coordination/runner-tutorial-20261002
- 所有Repository：awop-web
- Integration target：awop-web develop
- 優先度：P1
- 対応要件：利用者の「Runnerの中にはRunnerのステータスと導入手順だけ」依頼、requirements/05-local-runner.md
- 依存：AWOP-05-10-R8（DONE）、AWOP-05-10-R7（DONE）
- 見積もり：0.5人日

## 目的と範囲

名前メニューのRunnerパネルは本人Runnerのステータス（名前・Project接続・AI CLI状態を含む）と「導入手順を見る」Linkだけにする。loading/errorと再試行はステータス表示の一部として維持する。ダウンロード・対応OS詳細・登録コード発行・接続登録の説明と更新ボタンはメニューから除き、既存/runner/setupへ移す。API・権限・登録Contractは変更しない。

導入ページでDMG取得と本人の登録コード発行ができるよう、現在のComponent・API・期限cleanupを移動/再利用する。登録済み情報を必要以上に複製しない。メニューLinkでprojectIdを明示的に渡して既存Project単位readを使用する。URLは公開Project識別子だけを許容し、コード・秘密値は渡さない。projectIdなしで直接訪問した場合も説明は読み、必要なProject選択への導線を表示する。不正/欠落ContextでAPIを送らない。Client操作は小さなClient Componentへ置き、説明とMetadataはServer Componentを保つ。登録コードは初期表示で発行せず、明示操作で既存APIを使う。期限・一回消費・CSRF・HTTPS・ダウンロードMetadata検証は既存動作を維持する。

手順文は移動先の実ボタンに合わせる。ページ→AWOPへの戻る導線を維持する。新しいAPI、永続化、polling、依存、外部画像/フォント、Task実行は不要。既存機能の移動とメニュー整理だけを実装する。

## Write Scope

- src/app/current-user/CurrentUserMenu.tsx
- src/app/runner/setup/
- tests/current-user/interaction.integration.test.ts
- tests/current-user/render.integration.test.ts
- tests/runner-setup/

## Read Scope

- src/app/current-user/
- src/app/runner-settings/
- src/app/globals.css
- tests/current-user/
- tests/helpers/
- package.json
- .agents/skills/awop-web-ui/

## 受け入れ条件

- [x] Runnerメニューはステータスと導入手順Linkのみ。導入/ダウンロード/登録操作を表示しない
- [x] loading/error中もLinkを維持、ステータス再試行は機能する
- [x] 導入ページで既存DMGダウンロードと操作時だけの登録コード発行が利用可能。期限cleanup・エラー・二重発行防止を保持
- [x] 公開Project Contextを引き渡し、Contextなしで説明/Project選択導線を表示。コードをURLに保存しない
- [x] 文言・戻る導線・狭い画面・focusを維持。不要になったメニュー側コード/importを削除
- [x] 対象Lint、型検査、既存関連Testと移動操作の必要最小限の検証、Build、diff checkが成功

## 実施条件

R8の未Commit成果を引き継ぐ。Write Scope競合なし、依存/既存API成立済み。awop-react-quality、awop-nextjs、choose-effective-testsを適用する。既存interaction Testを移動先に適合させて再利用し、無関係なTestや実装を写したTestを増やさない。成功検証は同じSnapshotで反復しない。製品コードはWorker、正式Ticket/SummaryはCoordinator。Git Commit・Push・PR・外部接続・Staging・実コード発行は範囲外。

## 受入Evidence（2026-10-02）

Worker attempt 01の8ファイル差分を確認。旧メニューのダウンロード・対応OS詳細・登録操作・更新説明を除去し、本人ステータスと導入手順Linkを維持。移動先の既存API、操作時発行、期限cleanup、Context欠落時のAPI非実行を確認。対象Lint・型検査・関連Test 24件・Buildが成功。型検査とBuildの生成型競合はBuild後の型検査成功で解消。ローカルWebへ差分だけを統合し8ファイル一致、導入ページHTTP 200・Project選択と戻る導線、diff checkを確認。画面キャプチャと実登録コード発行、Staging反映、Commit/PRは未実施。

## ローカル整理（2026-10-02）

利用者承認により最新develop基準の専用Group Branchへ成果をまとめ、Web Commit `cc4fb36`に保存。Push・PR・Staging反映は未実施。

## PR準備の再確認（2026-10-02）

利用者から同BranchのPR作成依頼を受けた。最終Commitのdevelopとの差分検査で、`src/app/runner/setup/personal-runner-resource.ts`の末尾に余分な空行を検出したため再開する。今回Workerが変更するのは同Fileの末尾空行の除去だけとし、動作・他File・Git履歴は変更しない。Workerは`git diff --check`で修正差分を確認する。Coordinatorが最終SnapshotのLint・型検査・既存Test・BuildとBranch全体の差分検査を確認する。新しいTestや全体TestのWorker側再実行は不要。Commit・Push・PRはCoordinatorが担当する。

## PR準備の再受入（2026-10-02）

Worker attempt 02のReportと実差分を確認し回収した。変更は対象Fileの末尾空行1行だけで、動作変更はない。CoordinatorがCommit `cc4fb36`の一時Snapshotで全体Lint、型検査、Build、通常Test 42件、current-user／runner-setup関連Test 24件の成功・skipなしを確認。空行除去後のWeb Commit `5a6353d`ではdevelopとの差分検査が成功した。空行だけの変更のため、成功済みの全体検証は再実行していない。既存next-env.d.tsの生成差分はCommitへ含めていない。Push・PR・Staging反映は未実施。
