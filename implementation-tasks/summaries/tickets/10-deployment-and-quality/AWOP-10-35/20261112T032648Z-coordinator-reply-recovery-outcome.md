# Request返信復旧の判定整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 局所変更と検証完了
- Execution Repository: control-plane
- Updated At: 2026-11-12T03:26:48Z

## 変更

返信復旧で認可・保存済み状態が変わった場合、独自情報を付けた例外ではなく、復旧不可の結果を返す。再送APIは従来どおり競合を返し、通常のメッセージ追加は既存の失敗分類を維持する。再照会時は従来どおり利用不能として扱う。判定までのDB操作は参照とロックであり、拒否後にCommandを書かない。保存処理そのものが失敗した場合は例外でTransactionを中断する。

## 検証

- 対象の返信復旧、Request、結果受領、RouteのUnit: 変更途中の108件と最終のRequest 84件が成功。追加したRouteの競合ケースも成功。
- Control Planeの製品・テスト型検査、対象Lint、`git diff --check`: 成功。検証した7ファイルと反映後の内容は一致。
- 実DBでの認可変更、競合、保存失敗時のTransaction確認は最終検証に残す。Commit、Pushは行っていない。
