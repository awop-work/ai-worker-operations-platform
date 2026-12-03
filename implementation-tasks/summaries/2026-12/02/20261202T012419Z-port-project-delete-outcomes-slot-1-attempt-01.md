# port-project-delete-outcomes 実行Summary

- Task: port-project-delete-outcomes
- Worker: slot-1
- Attempt: d80db00a-22f9-4d64-beae-bc6dfab2487c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T01:24:19.081Z

## 実行結果

26d9455と81a55d6の限定範囲をソース照合した。確認用GETと削除結果の主要なHTTP表現は対応するが、Rustは削除台帳を必要とし、台帳の確定失敗時にはDB削除後でも失敗を返し得る。今回、テストやサービスは実行していない。

## 変更Path

- なし

## 検証

- git show / git grep、対象の移植調査資料の読取: 指定コミットのソースを読み取り専用で照合。Gitは一時キャッシュ作成の警告を出したが、参照したソースは取得できた。
- 既存83表削除試験: 指示に従い再実行していない。既存のproject-deletion-rows.mdは専用PostgreSQLでの6回のDB部分の実行結果を記録している。

## Findings

- 報告（未検証）: 【readSnapshot・ソース照合】旧サービスはprojectContextを受け、対象projectId・name・versionを読み、存在しない、無効、または別Projectならnullを返す。状態変更はない（26d9455: src/control-server/project-access/project-deletion.ts:39,83、src/control-server/persistence/project-deletion-repository.ts:20,221）。旧通常構成のGETはこのサービスメソッドを使わず、server-runtime-owner.ts:297,320,623の別のfindUnique読取をroute-implementation.ts:442が呼ぶ。RustのGETは認証・Admin認可後に同じ3項目を取得し、version=1、operation=DELETE_PROJECTの確認DTOを返す（81a55d6: crates/awop-control-plane/src/browser_deletion.rs:65,88,94）。旧GETも同形式に直列化する（src/app/api/projects/[projectId]/route-implementation.ts:360,472）。内部のnullとHTTPの503は別境界であり、Rustに同名の公開サービスメソッドは確認していない。
- 報告（未検証）: 【deleteProject・ソース照合】旧サービス入力はProject context、actor、期待version、名前、日時、restoreGeneration等。入力検証後、保存層へ委譲し、ACCEPTED、DENIED、REJECTEDの4理由、FAILEDの理由を返す（26d9455: src/control-server/project-access/project-deletion.ts:15,23,48,75）。RustはHTTPで入力を検証し、project、actor、名前、versionをremoveへ渡す。対象の認可、version、名前、使用中状態を再確認し、成功なら200 SUCCEEDED、権限拒否は403、その他の拒否は409を返す（81a55d6: crates/awop-control-plane/src/browser_deletion.rs:125,169,195、project_deletion.rs:79）。旧HTTPもACCEPTEDを200、DENIEDを403、4拒否理由を409へ変換する（src/app/api/projects/[projectId]/route-implementation.ts:388,414）。Rustは旧サービスと同じ内部APIを公開する構造ではない。
- 報告（未検証）: 【失敗の伝搬・ソース照合】旧保存層はPrisma P2034およびDB 40001・40P01をRETRY_REQUIRED、それ以外をREMOVAL_INCOMPLETEに分類し、サービスが理由を保持する。HTTPは両理由をFAILEDのreasonCodeとして503で返す（26d9455: src/control-server/persistence/project-deletion-repository.ts:150,844,953、src/control-server/project-access/project-deletion.ts:57、src/app/api/projects/[projectId]/route-implementation.ts:403,435,553）。RustもSQLSTATE 40001・40P01をRETRY_REQUIRED、その他のストレージ・DB失敗をREMOVAL_INCOMPLETEとし、503 FAILEDに載せる（81a55d6: crates/awop-control-plane/src/project_deletion.rs:51、browser_deletion.rs:210）。旧のREQUEST_CONFLICTは公開型とHTTP変換にはあるが、この通常サービスの保存層結果にはなく、Rustの対応理由も確認できない。
- 報告（未検証）: 【状態変化・ソース照合】両版とも準備・claim後、削除時の失敗に対して成果物本体の復元と失敗記録を試みる。旧は保存層の失敗処理、RustはPREPARED→DELETINGと操作IDでのFAILED更新を行う（26d9455: src/control-server/persistence/project-deletion-repository.ts:856,899,953、81a55d6: crates/awop-control-plane/src/project_deletion.rs:170,192,350,391）。Rustはさらに台帳を必須とし、DB commit後に台帳confirmを行うため、confirm失敗は削除済みでもREMOVAL_INCOMPLETEになり得る（project_deletion.rs:367,371,385）。
- 報告（未検証）: 【通常起動と既存実測】旧はserver-runtime-owner.ts:623で削除サービスを構成し、Rustはmain.rs:221,267からhttp.rs:151,170経由で削除ルートを接続する。Rustの台帳有無は構成条件に依存する。既存比較資料は台帳なしのローカル条件で旧200・対象不在、Rust503・対象残存を記録し、台帳ありのRust結合試験を参照している（docs/migrations/rust/2026-11-30-parity/all-findings.md:193、additional-http-cases.tsv:51、81a55d6: crates/awop-control-plane/tests/project_deletion_http.rs:84）。この差を通常起動の全構成に一般化していない。
- 報告（未検証）: 【既存DB実測】docs/migrations/rust/2026-11-30-parity/project-deletion-rows.md:3は83表を照合し、監査、71表、Project本体の削除順が一致したと記録する。同:9では判断回答なしの抽出SQLは両版とも完了、回答待ち・回答済みでは同じ外部キー違反と記録する。各試行はロールバックされ、HTTP、成果物本体、台帳はこの試験の対象外。
- 報告（未検証）: 【未確認】今回の調査では両版のHTTP実行、実DB競合でのRETRY_REQUIRED発生、台帳confirm失敗時の実状態を再現していない。既存テストのアサーションは実行成功の証拠として扱っていない。

## Follow-up

- なし
