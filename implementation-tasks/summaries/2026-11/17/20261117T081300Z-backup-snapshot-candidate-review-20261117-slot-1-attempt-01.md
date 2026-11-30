# backup-snapshot-candidate-review-20261117 実行Summary

- Task: backup-snapshot-candidate-review-20261117
- Worker: slot-1
- Attempt: 9ca7e272-535b-4e06-8eb7-158b4d608be3
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-17T08:13:00.245Z

## 実行結果

候補は通常の安定したPrisma行では同じ結果になりますが、注入されたクライアントが返すgetter／proxy行では読み取り順序と結果を変えます。判定規則を一箇所に集約しつつ、現行の二回の評価を維持する代案を推奨します。

## 変更Path

- なし

## 検証

- 読み取り専用の差分・実装・要件・テスト調査: 完了。契約に従いテストは実行していません。

## Findings

- 報告（未検証）: [P2] 注入行のgetter／proxyに対する観測可能な挙動が変わります。src/control-server/backup/backup-generation-persistence.ts:513 では、presentかつ各必須列が安定して非nullの場合、現行は ID、checksum、version、complete をこの順に二巡してから、ID、checksum、version、consistencyPoint、complete を構築時に読みます。候補は二巡目を削ります。たとえば ID getterが最初の読み取りで有効値、二回目でnullを返す場合、現行はsnapshotをnullにして後続のmanifest検証やchecksum検証へ進みますが、候補は二回目の値をparseSafeStringへ渡してそこで入力エラーになります。getterが二巡目でthrowする場合も、候補はそのthrowを発生させず先へ進み得ます。createBackupGenerationRepositoryは注入clientを受け、そのdelegateの戻り値はunknownで、行をplain objectに限定していません（src/control-server/backup/backup-generation-contract.ts:236、:296、:312、src/control-server/backup/backup-generation-persistence.ts:668）。Readonly型はgetterやproxyを排除しません。
- 報告（未検証）: 安定した行では、present時に必須列のいずれかがnullなら両者とも同じ順序で短絡し、同じpersistence invariant errorを投げます。absent時はID、checksum、version、consistencyPoint、completeの順で最初の非null列まで読み、どの列が単独で入っていても同じエラーになります。全列nullなら後続処理へ進みます。present時のconsistencyPointはnullなら省略、非nullなら二回読みparseされ、complete=falseはnullではないため受理されます。これらの列自体の構築時の読み取りは候補でも同じですが、必須列の二巡目が消えたため、それらに到達する前のgetterの副作用やエラー優先順位は変わり得ます。
- 報告（未検証）: 後続ではmanifest整合性、core生成、manifest／backup checksum、DB payload、artifact payload、statusの順に検証されます（src/control-server/backup/backup-generation-persistence.ts:545）。DB payloadの存在とsnapshotの対応、checksumも検証されます（同:406）。complete=falseや整合点の不一致は成功判定を妨げます（src/control-server/backup/backup-generation.ts:90）。入力側はconsistencyPointとcompleteを任意とし、complete未指定をtrueにします（src/control-server/backup/backup-generation-input.ts:264）。要件はDBとArtifactを同じ整合点で保持し、失敗時に最終成功世代を削除しないことを求めています（requirements/10-deployment-and-quality.md:17）。
- 報告（未検証）: 代案: 必須列の非null判定を、ID、checksum、version、completeの順の短絡ANDを返す単一の局所predicateに定義し、present時に `if (!hasRequiredSnapshotFields(row)) throw ...`、続いて現行と同様に `hasRequiredSnapshotFields(row) ? Object.freeze({...現行の構築式...}) : null` と呼ぶ。predicateを適切な型ガードとして定義すれば構築時の型も絞れます。規則の定義は一箇所になり、現行の二回の評価、途中で値が変わった場合のnull分岐、property-read順序とエラー優先順位を維持できます。absent側と構築式は現行のままにします。評価回数まで一回に減らすことは、現行のgetter／proxy挙動の維持とは両立しません。
- 報告（未検証）: 既存unit testはrepository round-trip、payload改ざん、不完全generationなどを扱い（tests/unit/awop-10-03-c0-backup-generation.test.ts:534、:603）、integration testは実DBを使うround-tripを扱います（tests/integration/awop-10-03-c0-backup-generation.test.ts:254）。調査した対象には、保存行の各必須null列、absent時の各単独非null列、getter／proxyの読み取り順序を直接固定するテストは確認できませんでした。追加検証は、安定した行の上記境界、consistencyPointのnull／値、complete=falseと後続エラーの優先順位、および注入clientのgetter／proxyで二巡目にnullまたは例外となるケースを対象にすべきです。

## Follow-up

- なし
