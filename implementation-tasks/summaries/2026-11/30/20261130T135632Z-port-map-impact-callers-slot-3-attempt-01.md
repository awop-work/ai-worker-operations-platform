# port-map-impact-callers 実行Summary

- Task: port-map-impact-callers
- Worker: slot-3
- Attempt: 5b7109a3-ba83-4aaa-a0ec-9c3a75c32255
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T13:56:32.875Z

## 実行結果

指定された2版を読み取り、3対象の入口と確認できたRust側の対応を照合した。保存済みRequest影響結果のGETは対応するが、旧analyze操作の結果再取得とは別機能である。増分解析とNode分類は部分的な代替を確認した。Runner側の代替、分類器の全テスト、Production wiringの完全な追跡は指定読取範囲内の証拠だけでは確定できない。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree at 26d9455 and 81a55d6: 指定範囲のソースとテストを読み取り。テストは実行していない。gitは一時キャッシュ作成の権限警告を出したが、参照内容は取得できた。
- requirements内の関連要件を検索: requirements/12-acceptance-scenarios.md:113,149-151とrequirements/04-workflow.md:251を確認。現在の要件にはMap同期の次フェーズ送りが明記されている。

## Findings

- 報告（未検証）: 【analyze結果再取得・旧】26d9455:src/control-server/request/request-impact-analysis.ts:22-25,42-70は公開Portのanalyzeで既存commandをoperationKeyまたはidempotencyKeyで取得し、Request・actor・generation・Runner/session・現在のintake snapshotを確認後、結果未着ならPENDING、成功なら検証・投影したCOMPLETEDを返す。tests/unit/request-impact-analysis.test.ts:54-73は再送なしのpoll、完了、別ユーザー・異なるkey・古いcontextの拒否を検証する。tests/integration/request-intake-conversation.test.ts:1270-1286,1289-1305はProduction composition経由のdispatchと再接続回復を扱う。
- 報告（未検証）: 【analyze結果再取得・製品入口】旧GET src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/route-implementation.ts:9-29はcontractVersionIdを必須とし、analyzeではなく保存済み結果のreadを呼ぶ。旧tests/api/request-impact-analysis.test.ts:38-55,72-78はGETがmutationを起こさずoperationKeyも拒否することを確認する。したがって旧analyzeのpollをこのHTTP GETの既存機能と見なせない。調査範囲のsrc/testsではanalyzeの直接呼出は上記テストで確認したが、製品側の直接呼出は確認できなかった。
- 報告（未検証）: 【analyze結果再取得・Rust】81a55d6:crates/awop-control-plane/src/request_impact_read.rs:24-29,42-61,134-187は最新Contract Versionの保存済み影響をsnapshot digest等で検査して投影する。tests/browser_auth_http.rs:3087-3110,3147-3180は未保存・完了・staleを検証する。runner_conversation_delivery.rs:263,291-310,350-360には影響結果の受理・保存があるが、旧analyzeのoperationKeyによるPENDING/COMPLETED取得に対応する入口は確認できなかった。保存済みGETや受理処理だけでは旧pollの代替と判定できない。ただし旧製品HTTPにpollが存在したという証拠もないため、製品回帰と断定しない。
- 報告（未検証）: 【incremental・旧】26d9455:src/control-server/analysis/incremental-analysis.ts:570-606,609-658,662-678は公開関数とfactoryを持ち、確認済みRemoteを対象にGeneric Analyzerを呼び、変更pathと直接隣接するNodeからRELATED_NODES scopeを生成する。tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:417-451は実際の解析結果とscopeを確認し、tests/integration/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts:197-219も直接呼ぶ。指定src範囲での関数名検索ではProduction側の直接呼出は見つからず、ライブラリ入口とテスト上の利用が確認できる。
- 報告（未検証）: 【incremental・Rust】81a55d6:crates/awop-control-plane/src/lib.rs:50-52はincremental consistency、snapshot、applicationを公開する。map_incremental_consistency.rs:334-425,428-504は受領済み解析結果の形、証拠、scopeを検査し、map_incremental_application_proof.rs:291-308はdraftとの照合に使う。一方、これらは旧関数のGit解析実行と隣接Node選択そのものの代替とは確認できない。Runnerの実装は指定読取範囲外であり、不足をシステム全体の欠陥とは断定できない。
- 報告（未検証）: 【Node分類・旧】26d9455:src/control-server/analysis/map-node-rename-merge-split.ts:183-202,290-319,323-348,352-419,443-465は公開の純粋分類器で、rename/delete/mergeは同一性を未確定として承認候補にし、mergeの同一Version・循環を検査し、splitは自動確定を拒否する。指定src/tests内の分類器名・モジュール名検索では直接利用または直接テストを確認できなかった。tests/unit/awop-08-09-c0-map-change-approval.test.ts:399-402は手作りのsplit分類を承認評価に渡す別のテストであり、分類器自体の検証ではない。
- 報告（未検証）: 【Node分類・Rust】81a55d6:crates/awop-control-plane/src/map_incremental_consistency.rs:373-381,487-492はファイルrenameを承認候補とし、同ファイル:655-670が検証する。map_incremental_snapshot.rs:147-178,437-452はrenameでIDを再利用する計画を検証する。これらは旧分類器のmerge/split入力検証や分類を同条件で提供する証拠ではなく、rename処理も対象と責務が異なるため部分対応に留まる。
- 報告（未検証）: 【要件との区別】requirements/12-acceptance-scenarios.md:113,149-151はRemote統合後の増分更新とNode同一性・統合・分割が不明な場合の承認を記載する一方、requirements/04-workflow.md:251はMap同期拡充を次フェーズへ送り、未同期だけでDONEを止めない決定を記載する。旧ライブラリ入口の移植不足と、現行リリースの必須製品機能の欠落は区別して判断する必要がある。

## Follow-up

- 旧分類器の直接テストの有無とRust側の対応を全テスト名・動的参照まで追跡する。
- Runner側で増分Git解析と関連Node選択を担うか、許可された範囲を拡張して確認する。
- Rustの旧analyze相当の呼出元・結果再取得とincremental applicationのProduction wiringを、対象範囲を限定して追加追跡する。
