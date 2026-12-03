# review-provider-policy-uses-dec03m 実行Summary

- Task: review-provider-policy-uses-dec03m
- Worker: slot-3
- Attempt: f589c8ce-29dc-447e-8490-f09f36fdf767
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T01:58:54.628Z

## 実行結果

固定版の静的照合では、旧許可ペアの評価・失効・再検証を製品から呼ぶ起点は確認できなかった。一方、旧Project Settingsの製品読取は許可レコードに依存しており、配布Rustにはその読取・検証がない。正常なHTTP応答からは両版ともprovidersを除外するが、旧データが不正な場合のHTTP結果には差が生じ得る。実行監査のcaptureは対象外とした。

## 変更Path

- なし

## 検証

- git grep / git show 26d9455, 81a55d6; 既存parity表の参照: 指定範囲の静的調査。テストやDB操作は実行していない。

## Findings

- 報告（未検証）: 旧許可ペアの公開ライブラリ: src/control-server/provider-permission.ts:423-470はProjectとRunner Ownerの両レコードがALLOWEDで、Project、Owner、Provider、Adapter、Accountが一致する場合だけALLOWEDを返す。同:704-738はsnapshot生成・事前評価、同:776-841は不正な現在レコード、失効、identity/version変更をSTOP_WAITINGにする。固定旧版のsrc検索とdocs/migrations/rust/2026-11-30-parity/source-symbol-uses.tsv:774-780では、これらの外部製品呼出は確認できない。レコードparserの非テスト呼出はsrc/control-server/persistence/provider-permission-repository.ts:620,637、snapshot parserは同/execution-policy-snapshot-repository.ts:312,355,377だが、両repositoryのfactoryは固定旧版src内に生成呼出が見つからない。配布Rustのcrates/awop-control-plane/srcには対応するペア評価・失効・再検証実装を確認できない。これは未使用の旧公開機能についての非対応であり、製品実行時の失効回帰とは断定できない。既存のtests/integration/awop-09-06-provider-permission-records.test.ts:91-96は専用DB設定の検査で、ペア評価や失効の結果を検証しない。固定版で当該公開関数を直接呼ぶ試験も確認できなかった。
- 報告（未検証）: 製品設定の残存依存: 旧src/auth/server-bootstrap.ts:1329が設定readerを構成し、src/control-server/persistence/project-settings-read-repository.ts:737-750はProject許可とactive Runner Owner許可を読み、同:594-647で状態・識別子を検証して集計する。tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:409-495は2 Owner中1人がALLOWEDの入力でSOME、available=false、およびaccount非露出を確認する。旧settings serializerはsrc/app/api/projects/[projectId]/settings/route-serialization.ts:358-374,395-429でprovidersを受け入れるがHTTP応答に出さない。Rustのcrates/awop-control-plane/src/browser_project_settings.rs:63-138も応答にprovidersを含めず、該当許可テーブルを読み取らない。したがって正常な上記入力のHTTP表示は一致する一方、例えば保存済みProject許可のproviderIdが旧identifier検査に失敗する場合、旧readerは例外を出しroute-implementation.ts:301-312で503となるのに対し、Rustはその行を検査せず他の読取が正常なら200を返す。この差が実DBで到達可能かは当該不正値のDB制約と同一データでの両HTTP応答の観測が不足しており、確定的な製品不具合とは判定しない。

## Follow-up

- 専用Test DBで旧制約が許す不正または歴史的な許可行を特定し、同一状態の旧・Rust settings GETについてHTTP状態と応答を比較する。許可行の読取失敗時も別入力として確認する。
- 旧公開ライブラリそのものの互換性が移植対象に含まれる場合は、ALLOWEDペア、両側のREVOKED、identity/version変更、不正snapshotを同一入力で比較できるRustの公開境界と既存試験を指定する。
