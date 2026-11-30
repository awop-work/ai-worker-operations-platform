# test-audit-control-plane-batch-154 実行Summary

- Task: test-audit-control-plane-batch-154
- Worker: slot-1
- Attempt: 394287c7-b011-49f4-a168-7b7bad8f26fc
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:13:41.032Z

## 実行結果

静的監査: 16宣言・16登録ケース。A 15、U 1、B/C/D/E/F 0。ループはテスト登録ではなく単一ケース内の複数検査。分類はケース全体の最も重要な検出価値であり、一部の重複や実装詳細を含みうる。実行状況と価値は独立・重複しうる。テスト実行・変更・外部接続なし。基準コミットは提示された926772ffe2e8b13644de942190671860012db6c7を前提とし、実HEADの独立検証はしていない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象テスト、CI workflow、package.json、tsconfig、compiled-test runner、関連要件と正式Ticket: 16個のnode:test宣言を確認。ループはいずれも登録外ではなくケース本体内で、データ駆動による追加登録はない。テストの実行やCI実績確認はしていない。

## Findings

- 報告（未検証）: 要件根拠: spec/requirements/10-deployment-and-quality.md:71,79,85,134、spec/requirements/09-interface-and-artifacts.md:198、およびspec/implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-03-consistent-backups.md:14-36,49-55。DB/Artifact同一整合点、削除記録、復旧候補、別鍵暗号化と外部操作の個別承認が重要。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:3-5,17-39 はPRと手動起動のcheckでRUN_DATABASE_INTEGRATION=0、npm run checkを実行。package.json:43-45,51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,71-85,98-123により対象はコンパイル後に通常テストとして発見される設計。scripts/quality/database-gate-test-paths.ts:11-13,126-153の除外はintegrationパスのみで、このunitファイルを除外しない。個別skipや環境条件は対象ファイルにない。CI実績や実際の成功は未確認。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:216 — A: 合成入力で成功・DB/Artifactのbytes由来checksum/size、削除記録、目的地/暗号化メタデータ、syntheticの復旧候補除外、入力順序非依存checksumを検査。複数の公開・復旧上の振る舞いを含む。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:268 — A: captured payloadの正例とDB snapshot ID/version/整合点/size/bytes/checksumの不一致、snapshot/payload欠落、Artifact ID/version/size/body/checksum不一致・欠落の拒否。getterを読まないという短絡検査は実装詳細でもあるが、ケース全体は復旧integrityを守る。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:308 — A: DB/Artifact capture portに整合点を伝え、実bytesからsizeとchecksumを再計算し、capture-and-prepareをCAPTUREDかつ復旧候補とする正常経路。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:355 — U: 削除理由欠落時にARTIFACT_DELETEDを補い生成記録へ引き継ぐ。削除記録自体は要求されるが、この既定値が重要な外部契約か内部便宜かの根拠を確認できない。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:370 — A: DB源の偽装されたエラーとArtifact源の例外の双方を固定メッセージに置換し、ソース内部情報を露出しない境界を検査。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:389 — A: 任意の偽capture portからprovenanceを発行せず拒否する。親Ticket:53のcapture provenance境界に対応。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:405 — A: Artifact取得後の2回目DB取得で整合点がcp-7からcp-8に変化した場合にcaptureを拒否。異なる境界のArtifact側変化は:452で検査。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:432 — A: RAW_LOGを含むcaptureをprepare境界で拒否。spec/requirements/09-interface-and-artifacts.md:195-198のbackup対象外に対応。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:452 — A: DB取得後の2回目Artifact取得で整合点がcp-7からcp-8に変化した場合にcaptureを拒否。DB側変化の:405とは異なる故障。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:479 — A: 同一整合点でも2回の読取り間に内容が変化すれば拒否、変化なしは成功。単一登録内のchangeはnone/database/metadata/bodyの4値。databaseはDB bytes、metadataはArtifact version、bodyはArtifact bytesを変更する。:405/:452の整合点変化とは異なる故障。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:513 — A: 永続化前のArtifact payloadとmanifestの対応を検証し、version/checksum/byteSize不一致およびpayload欠落を拒否。単一登録内の変更は3値で、その後に空配列を別途検査。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:534 — A: メモリdelegate経由のrepository往復でchecksum、manifest、削除記録、DB bytes、payload、候補一覧を検査し、他project参照、保存destinationの不正値、DB payload改ざんを拒否。単一登録内のdestination変更はprovider/region/storageClass/publicの4値。実DBによる保証は検証していない。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:603 — A: 不完全DBの失敗・候補除外、metadataのみとsynthetic入力、改ざん・再利用されたcapture、project/restore generation/target version不一致、Artifact body欠落の拒否。多くの異なるprovenance・復旧境界を1ケースにまとめている。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:716 — A: DB整合点不一致とArtifact target version不一致を拒否し、不完全DBを失敗・候補除外にする。最後の不完全DB検査は:603と同一入力境界・結果の重複だが、他の否定検査が残るためケース全体をBとはしない。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:769 — A: 外部転送の未承認・旧data scope・非候補を拒否、同一鍵を拒否、無効鍵を拒否し暗号化復号と外部payloadのserialization一致・鍵情報非同梱を確認。単一登録内のinvalidKeyはundefined、key欠落、31-byte keyの3値。
- 報告（未検証）: tests/unit/awop-10-03-c0-backup-generation.test.ts:861 — A: 暗号文の1 byte改ざん後、復号時にintegrity invariant errorとなることを検査。:769の正常往復とは異なる認証失敗。

## Follow-up

- :355の既定削除理由が互換性上の必須契約か、また他テストによる完全代替があるか確認する。
- Aは当該検査が重要な固有故障を持つという静的判断であり、全リポジトリの意味的重複を完全に証明したものではない。削除判断の前に各候補の全assertionと安定した代替境界を照合する。
