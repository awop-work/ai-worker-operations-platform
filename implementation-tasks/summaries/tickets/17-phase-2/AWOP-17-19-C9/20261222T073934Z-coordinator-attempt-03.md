# AWOP-17-19-C9 実行Summary

- Worker: Coordinator
- Attempt: 03
- Outcome: completed
- Execution Repository: control-plane / ops / web
- Updated At: 2026-12-22T07:39:34Z

## 実行結果

管理画面が結果を照会するURLを公開契約に合わせ、管理ホストで採用・見送り・結果照会を転送する。見送り応答の消失後に、元の操作の結果を取得できることを確認した。

## 変更Path

Webの feedback-api.ts@865c1090a6、interaction.integration.test.tsx@039950c4c3。Opsの Caddyfile@807f4e7509、admin_hosts.rs@0bb8b5a403。Control Planeは起動設定、専用接続処理、管理HTTP、移行SQLと関連試験を検証した。

## 検証

変更前のWebは両管理者で照会に失敗し、Opsは結果照会を拒否した。変更後は画面27件、型検査、対象Lint、管理ホスト5件、差分検査に合格した。外部通信を切ったCaddy 2.11.4と模擬APIで12通りを確認した。Control Planeの専用接続5件と専用PostgreSQL 16の移行・管理API統合試験も成功した。

## Findings

公開契約の提案IDと操作IDは英数字、ハイフン、下線の1〜128文字。管理ホストだけが3経路を転送し、通常ホスト、廃止する形式のURL、余分なパス、転送元を名乗るヘッダーを拒否した。専用DBではIssue IDと番号に重複がなく、採用2件、見送り3件、内部終了3件を確認した。

## Follow-up

外部サービスに実送信せず、配布も行っていない。起動時に専用設定がないと連携は無効。照合対象にない文面は保留し、応答を失い作成先を特定できない場合は確認中を保つ。実環境の構成確認と公開候補での経路確認は別途行う。
