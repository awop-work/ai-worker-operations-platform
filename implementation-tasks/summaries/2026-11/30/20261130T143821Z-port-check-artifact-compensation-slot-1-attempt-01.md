# port-check-artifact-compensation 実行Summary

- Task: port-check-artifact-compensation
- Worker: slot-1
- Attempt: 183bc926-683e-4ca0-9e21-2ba585c834dc
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:38:21.094Z

## 実行結果

旧TypeScriptの通常共有と配布RustのRunner受信について、本体書込み後のDB失敗、削除失敗、再実行時の補償・監査を比較した。両者とも永続的なSTAGING所有記録と復旧処理を持つが、初回補償のタイミング、監査系列、再受信の扱いには差がある。

## 変更Path

- なし

## 検証

- 指定されたソース、requirements、既存試験の読み取り: 実装変更・外部接続・テスト実行なし。既存試験の記述を確認した。

## Findings

- 報告（未検証）: 比較の前提: 本体書込みは完了し、Artifact MetadataとARTIFACT_SHARED監査を含むDBトランザクションが実際にロールバックされた場合を比較する。コミット済みだが応答だけ失敗した場合は別に扱う。
- 報告（未検証）: 旧TypeScript: share()はトランザクション失敗後に補償を呼び、確定済みMetadataがあれば本体を保持する。未確定のSTAGINGなら直ちに削除し、読戻しで不在を確認してCOMPLETEDにする。即時削除成功の経路には削除監査の追記はない。根拠: src/control-server/artifact/artifact-share-ingress.ts:1220、src/control-server/persistence/artifact-lifecycle/staging.ts:503。
- 報告（未検証）: 旧TypeScript: 即時削除または不在確認が失敗するとDELETE_FAILEDと再試行時刻を永続化し、監査ポートがある構成ではARTIFACT_DELETION_PLANNEDとARTIFACT_DELETION_FAILEDを記録する。再試行時はRETRIED、削除確認後にSUCCEEDEDを記録する。既存DB試験は24時間後の再試行とこの4イベントの順序を検証している。根拠: src/control-server/persistence/artifact-lifecycle/staging.ts:426、src/control-server/persistence/artifact-lifecycle/recovery.ts:223、tests/integration/awop-09-08-artifact-share-transaction.test.ts:695。
- 報告（未検証）: Rust: 本体書込み前にSTAGINGを別トランザクションで確定し、その後Metadata、ARTIFACT_SHARED、COMMITTEDを同一トランザクションで保存する。書込み後のattachまたはcommit失敗時、受信処理内に即時削除はなく、残ったSTAGINGを復旧ワーカーが処理する。根拠: crates/awop-control-plane/src/runner_artifact_ingress.rs:265。
- 報告（未検証）: Rust: 現行Restore GenerationでProject削除処理がないSTAGINGは1分経過後に復旧対象となる。MetadataがなければPENDINGとPLANNEDを確定し、次の処理で本体の復号・digest・サイズ照合後に削除する。成功時はCOMPLETEDとSUCCEEDED、失敗時はDELETE_FAILEDとFAILEDを同じDBトランザクションで記録し、24時間後にRETRIEDを経て再試行する。ワーカーは15秒間隔で巡回する。根拠: crates/awop-control-plane/src/artifact_recovery.rs:12、:130、:145、:164、:271、crates/awop-control-plane/src/artifacts.rs:156。
- 報告（未検証）: 再実行と確定済み保護: Rustは同一のSTAGING内容なら受信を再開でき、Metadataと共有監査が双方一致する確定済み再送は成功として扱う。一致しない組合せは拒否する。復旧でも一致する確定済みMetadataがあればSTAGINGをCOMMITTEDにして本体を保持し、不一致のMetadataが存在する場合も削除しない。旧TypeScriptも補償時にMetadataが存在すれば本体を保持し、コミット後の応答失敗で削除しないことを既存試験が確認している。ただし、この証拠だけで旧通常受信の再送仕様全体がRustと同一とは断定できない。根拠: crates/awop-control-plane/src/runner_artifact_ingress.rs:114、:162、crates/awop-control-plane/src/artifact_recovery.rs:110、tests/integration/awop-09-08-artifact-share-transaction.test.ts:485。
- 報告（未検証）: 削除の安全確認には差がある。旧TypeScriptは削除後に読戻して不在を確認する。Rustは削除前に本体の認証・digest・サイズを照合し、削除呼出しの成功で完了とする。Rustの既存単体試験は不一致本体を保持し、一致本体の削除と不在時の再削除を確認している。根拠: src/control-server/persistence/artifact-lifecycle/recovery.ts:455、crates/awop-control-plane/src/artifacts.rs:203、:399。
- 報告（未検証）: 提案: 移植上の同等性判断では、即時補償と非同期補償の差、および即時削除成功時の監査差を明示して受け入れるか確認する。Rustの受信後DB失敗、削除失敗、ワーカー再起動、監査失敗後の再実行を同一前提のDB結合試験で確認すると、ソース上の推論を実行結果で裏付けられる。
- 報告（未検証）: 未解決: 読取範囲のRust試験では、対象の受信からDB確定失敗・復旧・監査までを通す試験を確認できなかった。テストは実行しておらず、DB環境での動作や必須試験の実行可否は未検証。要件の正本に、今回の補償監査系列を直接規定する記述は確認できなかったため、差を仕様違反とは断定しない。

## Follow-up

- なし
