# AWOP-17-01 実行Summary

- Worker: coordinator
- Attempt: 手動記録／レビュー後の担当変更・受領と復元
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-14T16:20:15Z

## 実行結果

担当変更・解除の応答が失われたとき、Webは元の操作IDで結果だけを照会する。専用DBのHTTP試験と画面の描画試験をつなぎ、保存済み・未保存・失効を区別し、二重の変更を防げることを確認した。

## 変更Path

- [Control Plane #201](https://github.com/awop-work/awop-control-plane/pull/201) `42bdc106c` の担当変更・受領処理、照合値、追加移行とバックアップ復元。
- [Web #67](https://github.com/awop-work/awop-web/pull/67) `b554efe91` の担当者欄とAPIクライアント。
- [Protocol #29](https://github.com/awop-work/awop-protocol/pull/29) `3080f1d9a` の担当変更POST、受領照会のGET、公開型と検証関数。
- `detailed-design/api/README.md`、`detailed-design/database/README.md`、[正式チケット](../../../../17-phase-2/tickets/AWOP-17-01.md)。

## 検証

- [照合値の指摘](https://github.com/awop-work/awop-control-plane/pull/201#discussion_r4914967842)を固定版 `7642fd65b` の `schemas/common/result-event.schema.json` と照合。操作ID文字列、4要素の対象、固定順の入力から独立にSHA-256を計算し、Web受領・Runner受領・担当解除の全9項目が一致した。受領時は実際の開始指示と予約を参照した。
- 専用PostgreSQL 16.13で移行81件適用済みのDBに1件を追加し、元の行を維持した。新規DBへの82件の適用と履歴検査も成功した。
- `receipt_outcome_over_http_and_postgres` と `session_http_matches_cookie_csrf_and_persisted_transition` が合格。確定前後の切断、照会が先のときの遅延要求、同時変更、担当解除、失効、権限・本人・世代・入力の不一致、監査エラーによる巻き戻しを確認した。
- [保留が解除されない指摘](https://github.com/awop-work/awop-web/pull/67#discussion_r4914968437)に対し、試験用コピーでHTTP応答を取得し、生成した検証関数とWebのAPI・描画処理に渡した。未保存・解除済み・変更済み・失効の4条件に、即時確認と再読み込みを組み合わせた8件で変更送信は各1回。確定後は現在の担当を選び直せた。本人受領の1件でも再送せず同じ実行を表示した。
- ハンドラーとWebの接続には合成データを使い、Webの通信先を試験用に差し替えた。実ブラウザ、稼働中のサーバーと端末をつないだ通し試験は行っていない。
- [Runner #81](https://github.com/awop-work/awop-runner/pull/81) `7b9e85c9c` の一時コピーで、サーバーから得た結果不明と再接続時の照会応答を通信処理と状態復元に渡した。受領要求は1回で、新セッションで対象を確認した後も元の要求で照会した。所有者以外にも読み取り可能な一時領域では保存を拒否し、所有者専用の領域では再起動後に同じ操作・実行を復元した。保留は解除され、復元前の古い状態から同じ受領を始めることはできなかった。

## Findings

削除済みProjectを含むバックアップでは、外部キーの適用前に操作記録6件が残り、復元が失敗した。新しい表を削除の再適用に含めた結果、削除側は0件、存続側は1件となり、両外部キーの適用に成功した。表と移行履歴の不一致、行削除の失敗や後段の失敗では処理を中断し、途中までの削除は残らなかった。運用者用CLIで移行前後の2通りの暗号化保存・復元試験が合格した。

## Follow-up

適用順はDB移行、サーバー、Web。サーバーとWebは取り込み済みの共通ライブラリを維持した。新しい操作IDを送っていない旧画面の保留記録は、新形式の照会に流用しない。実機での受領・切断・復旧は[通常起動したMac](../../../../17-phase-2/tickets/AWOP-17-23-C4.md)と[コンテナ](../../../../17-phase-2/tickets/AWOP-17-08-C7.md)で確認する。
