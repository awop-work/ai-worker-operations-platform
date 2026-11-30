# request-plan-native-errors-review-20261116 実行Summary

- Task: request-plan-native-errors-review-20261116
- Worker: slot-1
- Attempt: 72e9d345-a2c4-40b7-bc70-9320bf99f78b
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-16T03:12:56.578Z

## 実行結果

候補パッチを直前の実装と照合した。認可判定、検証順序、トランザクション内の拒否およびグラフ競合処理の条件に変更は見つからなかった。一方、エラーのmessageによる分類で、無関係なエラーをRequest Planエラーとして扱う回帰がある。

## 変更Path

- なし

## 検証

- git apply --check [local path omitted] 成功。パッチは現在のファイルに適用可能。
- 静的レビュー: 指定に従い、テスト実行、DBアクセス、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 中: 候補の src/control-server/request/request-plan-errors.ts は任意の Error を message だけでRequest Planエラーと識別し、既存の code より優先する。例えば、別の依存先が message に REQUEST_PLAN_CONTROL_AUTHORIZATION_DENIED、code に別の障害コードを持つ Error を返すと、src/app/api/projects/[projectId]/requests/[requestId]/plan/route-implementation.ts の読取経路は従来の障害応答ではなく404に分類する。codeを持たない未知の Error でも同じ文字列なら既知の400／403／409等に分類され、障害が隠れる。src/control-server/request/request-plan-control.ts の readErrorCode でも message が repository の code に優先するため、両者が衝突すると VERSION_CONFLICT の再読込・グラフ照合が省略され得る。発生には依存先エラーの message が予約文字列と一致する条件が必要であり、今回読んだ実装でその衝突の実例は確認していない。エラーの発生元を区別できる識別方法を設け、未知の Error と異なる code を持つ Error の扱いを検証することを推奨する。
- 報告（未検証）: 観測: src/control-server/request/request-plan-control.ts の従来エラーは name が RequestPlanControlError、固定の説明 message、列挙可能な code と任意の field を持つ。候補は通常の Error に変わり、name は Error、message とスタック先頭はコード文字列になり、code と field は失われる。指定された src 内では削除された field や stack を消費するRequest Plan固有の本番コードは見つからなかった。外部のログ収集・監視や指定範囲外の利用者への影響は確認できない。
- 報告（未検証）: 観測: 通常の候補エラーではブラウザー向けの入力不正、Runner利用不可、認可拒否、競合の応答分類と、Runner向けの既存分類を新しい判定関数で維持している。未知の message が予約コードと一致しない場合は従来どおり既存 code の判定または利用不可応答に進む。
- 報告（未検証）: 観測: src/control-server/persistence/request-conversation-operation-repository.ts の applyReservedResult は apply 完了後にAPPLIEDを記録し、例外を transaction の外で分類する。候補は例外の送出位置や rollbackOn の同一性判定を変えていない。src/control-server/request/request-plan-control.ts の認可・最新性チェックおよび競合時のPlanと依存グラフの照合条件も変わっていない。実DBでのロールバックや同時実行の結果は、この静的レビューだけでは実証できない。

## Follow-up

- なし
