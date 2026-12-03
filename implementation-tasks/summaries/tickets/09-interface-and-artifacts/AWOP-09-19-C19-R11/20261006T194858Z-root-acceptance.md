# AWOP-09-19-C19-R11 受入Summary

- Worker: `root`
- Attempt: 手動記録／Runner状態同期
- Outcome: `completed`
- Execution Repository: `web`
- Updated At: 2026-10-06T19:48:58Z

## 実行結果

初期分析モーダルがページ取得時のRunner一覧statusを表示し続ける経路を置き換えた。開始条件取得のClient adapterで、プロフィールと同じ本人Runner Availability APIの結果を検証して取得し、共通の表示判定を使う。状態不明のとき古い一覧statusへ戻さない。

モーダルを開いている間は開始条件とRunner状態を5秒間隔で確認する。プロフィールも表示中のRunner状態を5秒間隔で取得し、停止・再開・手動再取得の成功後は対象Runnerの再取得を通知する。進捗の既存バックグラウンド取得は保持する。

Availabilityの変更・取得失敗で確認Versionを無効にし、旧callbackからの開始を拒否する。プロフィールの操作開始で進行中GETの適用順を無効にし、操作前の結果が停止後の状態を上書きしないようにした。APIの本人認可、CSRF、Version照合とServer判定は変更しない。

## 変更Path

src/app/current-user/RunnerAvailabilityControl.tsx、runner-availability-state.ts。src/app/project-maps/project-maps.tsx、project-maps-api.ts、project-maps-logic.ts。対応tests/project-maps、tests/current-user/interaction.integration.test.ts。

## 検証

関連API／logic／interaction／render 126件成功。Web型検査、対象TSX・Testのコンパイル、対象Lint、diff check成功。ローカル実行checkoutへ対象ファイルだけを反映した。実Runnerの停止・再開など状態変更を伴う実機テストは行っていない。Runner再配布・DB変更・Commit・Push・PRなし。

## Findings

Project Map全体とプロフィールの状態を巨大な共有Contextへ移さず、本人状態確認APIと表示判定を共有した。既存の取得順・選択Scope・離脱時cleanupを確認し、表示規則と再取得通知だけを小さなmoduleへ抽出した。不要になったモーダルのraw status表示と重複するプロフィールのlabel関数を削除した。

## Follow-up

なし。
