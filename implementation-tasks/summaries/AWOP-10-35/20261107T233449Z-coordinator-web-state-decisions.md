# Webの状態判定整理

- Worker: Coordinator
- Outcome: partial（直接反映。Browserを含む最終横断検証は未了）
- Execution Repository: web
- Updated At: 2026-11-07T23:34:49Z

招待画面のフォーカス先を画面状態別に整理し、Map解析の状態・PhaseとRequestの状態を、それぞれ許可された値が分かる分岐にした。既存の画面遷移、フォーカス先、API入力の許可・拒否とエラーを維持した。

## 変更Path

- `src/app/invite-acceptance/InviteAcceptance.tsx`
- `src/app/project-maps/project-maps-logic.ts`
- `src/app/request-center/request-center-api.ts`

## 検証

- 関連API／Logicテスト66件が成功し、skipはなかった。Request取下げ状態の組合せも既存テストで確認した。
- Map解析の状態とPhaseの56通り、招待画面のフォーカス先9状態について、変更前後の結果を比較した。フォーカス先の比較は模擬Documentによる確認であり、実Browserの検証ではない。
- Webの型検査と変更箇所のLintが成功した。反映前の入力と検証したSnapshot、反映後のファイルと候補が一致し、`git diff --check`は成功した。

## Follow-up

- 実Browser、実DB、実Git・Nativeを含む最終横断検証は残るコード変更の後にまとめて実施する。
