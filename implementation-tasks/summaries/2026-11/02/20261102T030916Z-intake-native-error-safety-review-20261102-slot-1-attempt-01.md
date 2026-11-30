# intake-native-error-safety-review-20261102 実行Summary

- Task: intake-native-error-safety-review-20261102
- Worker: slot-1
- Attempt: 23c5d84f-3950-445c-8d89-4a4d6aa85eb4
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-02T03:09:16.947Z

## 実行結果

3件の未適用パッチと指定範囲の本番利用箇所を読み取り専用でレビューした。修正を要する新たな回帰は確認されなかった。旧Runnerと新Protocolの組み合わせには移行順序の制約が残る。

## 変更Path

- なし

## 検証

- 3件のpatchとProtocol、Runner、Control Plane、Webの指定範囲を静的確認: 完了。Protocolの6つの参照失敗経路は同じ固定messageを投げ、Runnerは旧ProtocolのErrorも同じmessageで分類できる。Control Planeの本番利用箇所に旧Errorのnameまたはcodeへの依存は見つからず、Webの検索対象にも該当利用はなかった。
- テスト実行: このレビューでは実行していない。依頼に記載されたProtocol 213件、Runner 114件、Control 32件の成功は独立に再実行していない。DB integrationはコンパイル済みだが未実行との申告であり、DBを通る結果反映は未検証。

## Findings

- 報告（未検証）: 観察: protocol/runner-api/request-intake-contract.tsのproject、repository、evidence、question／answer、repository assessment、impact analysisの6経路は、パッチ適用後も固定messageのErrorとなる。runner/src/runtime/cli-adapters/local-cli-adapter.tsの修正はそのmessageをINVALID_REFERENCEへ写像し、その他の分類と正常入力の処理経路を維持する。
- 報告（未検証）: 観察: Runnerの修正はinstanceofとown property descriptorの取得を例外捕捉内で行い、code、field、message、causeのアクセサーを実行しない。ProxyのgetPrototypeOfまたはgetOwnPropertyDescriptorがthrowした場合は探索を止め、INVALID_FORMATへ安全にフォールバックする。探索は8段階に制限される。
- 報告（未検証）: 観察: runner-api/runner-conversation-contract.tsのvalidationFailure parserは固定codeと既知fieldのみを許可する。Runnerの既存テストはSAFE_STOPPED、payload不在、拒否値や合成秘密の非送信、および正常なdraftを確認している。提示されたRunnerパッチはProxy、code／field accessor、循環causeなどを追加するが、message accessorとdescriptor trapのthrowは追加テストで個別に実行されていない。
- 報告（未検証）: 移行上の判断: 新Runnerは旧・新ローカルProtocolの双方をサポートするため、先にRunnerを更新し、その後Protocolを更新する。旧Runnerは旧Errorのnameとcodeを要求するため、新Protocolとの組み合わせでは参照失敗をINVALID_REFERENCEとして分類できない。公開Error API変更は依頼で承認済みであり、この組み合わせをサポート対象とする回帰とは扱わない。
- 報告（未検証）: 未検証境界: control-plane/src/control-server/request/request-intake-result-ingress.tsはdecisionを検証し、現在のsnapshotに対して再検証するが、DB integration未実行のため、実DB上のtransactionと結果反映を今回のレビューだけでは保証できない。

## Follow-up

- 統合検証で専用テストDBを用いた該当DB integrationを実行する。
- 例外安全性の回帰防止として、message accessorとgetOwnPropertyDescriptor trapがthrowするProxyのケースをRunnerの対象テストに追加することを推奨する。
