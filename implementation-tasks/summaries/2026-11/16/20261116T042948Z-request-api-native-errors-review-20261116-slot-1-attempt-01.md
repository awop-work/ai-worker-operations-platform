# request-api-native-errors-review-20261116 実行Summary

- Task: request-api-native-errors-review-20261116
- Worker: slot-1
- Attempt: f0d0d010-8386-488d-bc9e-31185c2daaf9
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-16T04:29:48.988Z

## 実行結果

指定された未適用パッチと直前の実装を静的に比較した。発行済みエラーの厳密な識別が失われ、既存のDB統合テストにも未更新のエラー判定が残る。検証実行は依頼に従い行っていない。

## 変更Path

- なし

## 検証

- 指定パッチ、前回調査、対象Ticket・要件、指定範囲のソースとテストの静的照合: 完了。テスト、DB、外部サービスへの接続は実行していない。

## Findings

- 報告（未検証）: [P1] 発行元の識別が模造可能になる。パッチの src/control-server/request/request-api-errors.ts は export された REQUEST_API_FAILURE_ORIGIN と Error.message の組合せを受け入れる。直前の src/shared/error-family.ts は WeakSet に登録された同一オブジェクトだけを受け入れていたため、依存先が同じ symbol を使って作った Error は新実装では Request API 発行済みとして扱われる。例えば message が REQUEST_API_NOT_FOUND、cause が同 symbol、code が P2002 の Error は、従来 mapMutationError が P2002 を CONFLICT に変換していたが、候補では先に通過し、作成ルートは P2002 を優先するため conflict replay されず unavailable 応答になる。追加された模造テストは symbol を持たない場合だけで、この差を検出しない。
- 報告（未検証）: [P1] 必須DB統合テストに旧エラー形状の判定が残る。tests/integration/awop-03-07-approved-public-projection.test.ts:247 は不正な projectContext からの例外の code プロパティを直接検査しているが、候補は code を付けず message と cause に移す。パッチは同テストの import だけを更新しており、この opt-in DB テストは実行されると該当 assertion が失敗する。
- 報告（未検証）: [P2] エラーの観測可能な形状が変わる。src/control-server/request/request-api.ts:105 の従来エラーは code、field、RequestApiError という name、説明文の message を持つ。候補では code と field を直接公開せず、field は cause 内、code は message に移し、name と説明文も変わる。指定範囲内の本番消費箇所はパッチで新しい読み取りに対応しているが、直接プロパティを読む呼び出し元には互換性がない。field 自体は候補の requestApiFailure 経由では保持される。
- 報告（未検証）: 確認済み: opaque identifier の長さ、空白・制御文字・区切り文字の検証は既存の src/shared/opaque-identifier.ts と静的に同等。Repository、Approval、Reapproval の失敗コード変換、owner・Project の存在秘匿、version・状態判定、および Audit を含む transaction 内の throw の位置に、パッチ上の別の挙動変更は確認しなかった。
- 報告（未検証）: 確認済み: 通常の候補エラーに対して Browser、Runner、Request Plan、conversation storage は requestApiFailure を追加して従来コードを読める構成であり、P2002 から生成された通常の CONFLICT は作成時の所有者付き再読込へ到達する。未知の通常エラーは Request API から再送出される。ただし、上記の模造可能な origin や既存の code 優先処理を含む全実行経路、実DBの競合と Audit rollback は実行検証していない。

## Follow-up

- 厳密な発行 identity を維持する方針を決め、模造 origin、code の衝突、未知エラー、create-conflict replay を回帰検証する。
- DB統合テストの残存する直接 code 判定を候補の契約に合わせ、専用テストDBで関連する必須ゲートと Audit rollback・競合を確認する。
