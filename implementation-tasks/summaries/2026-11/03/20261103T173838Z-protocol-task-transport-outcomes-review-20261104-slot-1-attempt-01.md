# protocol-task-transport-outcomes-review-20261104 実行Summary

- Task: protocol-task-transport-outcomes-review-20261104
- Worker: slot-1
- Attempt: ec628cb6-76db-47dc-b3e8-44d8baa880aa
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-03T17:38:38.625Z

## 実行結果

直前のソースとの差分と指定された現行ファイルを読み取り専用でレビューしました。受理条件と既存の例外伝播境界に差分上の明白な回帰は見つかりませんでしたが、通常の不正入力を内部例外で処理している箇所があり、直接結果を返すという受入条件を満たしていません。以前のテスト差分が提供されていないため、直接パッケージテストの消失有無は確定できません。

## 変更Path

- なし

## 検証

- shasum -a 256 runner-api/task-transport.ts tests/task-transport.test.ts: 両ファイルとも契約に指定された現行 SHA256 と一致。テストの実行は禁止されているため未実施。

## Findings

- 報告（未検証）: 要修正: runner-api/task-transport.ts:641 と :644 の結果 API は、不正な runnerId や restoreGeneration を common/contracts.ts の throwing parser で検出し、例外を捕捉して { ok: false } に変換する。同様に ingress は task-transport.ts:483 の validateEnvelope が通常の不正フィールドに対して生成した例外を :528 で捕捉する。これは期待された不正入力を内部例外なしに直接結果として返す受入条件に反する。既存の検証順序と catch の範囲を保ちつつ、非 throwing の検証経路を使う必要がある。
- 報告（未検証）: 要修正: runner-api/task-transport.ts:723 は JSON.stringify の undefined 結果に対して Error を生成して直後の catch で捨て、別の Error を生成する。外部に見える固定メッセージは維持されるが、受入条件が禁じる合成例外が残る。undefined と stringify の例外をそれぞれ固定メッセージへ変換する経路には、不要な内部 throw を使わない。
- 報告（未検証）: 観測: 提供されたソース差分では、claim は version、runnerId、sessionId、restoreGeneration の順、message は version、kind、envelope、sessionId、必要な場合 repositoryId の順を維持する。response は EMPTY、PAUSED、CLAIMED ごとに厳密なフィールドを検査し、CLAIMED では command を期限より先に検証する。payload の循環、アクセサ、非 JSON 値、機密フィールドの拒否も差分上維持される。
- 報告（未検証）: 観測: strictRecord の prototype／ownKeys 例外は invalid に変換される一方、descriptor 例外は既存の catch 範囲外では伝播する。envelope 内の既存 catch は例外を invalid に変換し、CLI availability parser の例外は引き続き伝播する。tests/task-transport.test.ts:511 と :545 はその一部を確認している。これらの伝播は従来の境界を維持するため、全例外を一括捕捉する修正は適切でない。
- 報告（未検証）: 必要な追加テスト: 不正 runnerId、restoreGeneration、envelope の各フィールドで結果 API が内部例外を生成せず失敗すること、複数の不正フィールドがある場合に後続プロパティを読まないこと、claim／response／command の descriptor・get trap の既存境界、および stringify が undefined を返す場合の固定メッセージを確認する。既存の成功時読み取り順テストだけでは不正入力時の順序を十分に保証できない。
- 報告（未検証）: 観測: 提供された完全な task-transport.ts 差分で削除された公開シンボルは isTaskTransportContractError のみで、結果 API と結果型が追加されている。tests/boundary-entrypoints.test.ts:47 と tests/error-api.types.ts:51 は新 API と削除された predicate を確認する。ただし他ファイルの直前差分や以前のテスト内容は提供されておらず、無関係な export や直接パッケージテストが他所で失われていないことは確認できない。
- 報告（未検証）: 未解決: 公開 predicate の削除に伴う consumer 移行、固定依存先、supported version の整合は指定されたレビュー範囲の証拠だけでは確認できない。実装 Summary も Control Plane の移行と互換性検証を後続作業としている。

## Follow-up

- 期待された不正入力に対する内部例外を除去し、既存の読み取り順序と例外変換境界を検証する。
- 以前のテスト・公開 export の完全な差分と consumer 移行の証拠を提示し、消失と互換性を確認する。
