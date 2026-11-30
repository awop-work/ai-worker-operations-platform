# control-dashboard-read-outcome-design-20261104 実行Summary

- Task: control-dashboard-read-outcome-design-20261104
- Worker: slot-1
- Attempt: 3f155e6f-b184-43f6-81e8-f2f14ae34d83
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T09:33:33.701Z

## 実行結果

静的調査に基づき、Dashboard Operation read の結果型と利用側の移行案を示す。実装・テスト実行はしていない。指定範囲外の全利用箇所と公開エラー契約を確認できないため、移行の完了可能性は未確定。

## 変更Path

- なし

## 検証

- 指定されたソース、テスト、要件、Ticket、前回 Summary の読み取り: 静的確認のみ。テスト、DB、ネットワーク、実装は実行していない。

## Findings

- 報告（未検証）: 観察: src/control-server/persistence/dashboard-operation-read.ts:421 は入力の形状と ID を検証し、発行済み ProjectContext を要求してから projectScopeWhere で Project ID を得る。src/control-server/persistence/project-context.ts:100 の発行は認可検査そのものではなく、既に認可された Project に対する一貫性トークンの発行である。移行後もこの境界と検査順序を保持する。
- 報告（未検証）: 観察: dashboard-operation-read.ts:830 の RepeatableRead transaction は Task、要求 Operation／Execution、Runner Binding、Command、Result、Event を読み、行と相互 binding を検証する。Task 不在、別 Task の Operation、要求 Execution 不在、無効な Runner Binding 等は null、要求 Execution がなく Task のみ存在する場合は Execution が null の record を返す。ソートとクエリ順、同一 snapshot を変更しない。
- 報告（未検証）: 観察: 同ファイルの行検証は failInvariant を throw し、transaction catch は identity registry に登録済みの例外だけを再送出し、その他を store unavailable に変換する。結果を通常 return すれば read-only transaction は rollback から commit に変わる。単独の read transaction には対象 Ticket が mutation を禁止する一方、Runner availability は既存の外側 transaction を再利用しているため、利用側で失敗を正常な false に変えると外側の更新や応答が変わり得る。
- 報告（未検証）: 提案: DashboardOperationReadPort、readByTask、readByOperation を Promise<{ kind: 'ok'; record: DashboardOperationReadRecord | null } | { kind: 'input_invalid' | 'scope_denied' | 'invariant_violation' | 'store_unavailable' }> に統一する。parseInput と各行 validator を内部の成功値または明示的な失敗値へ変更し、transaction callback 内では検証失敗を逐次 return する。Result／Event の map は短絡可能な loop に変える。入力検証は transaction 前に実施し、不在は従来どおり ok/null とする。
- 報告（未検証）: 提案: transaction callback が返す invariant_violation は trusted validation の制御フローからのみ生成する。DB 呼び出しや transaction 自体が throw した値はプロパティや code を読まず store_unavailable とする。transaction の開始・終了失敗も同じ扱いにし、callback の結果が返った後に transaction が失敗した場合は store_unavailable を優先する。Error identity registry、例外 code 判定、例外を投げるだけの wrapper は不要である。無効な repository 構成は同期 factory の既存契約を踏まえ、直接 built-in Error を投げる方針が必要。
- 報告（未検証）: 観察と提案: src/control-server/workflow/dashboard-cancel-cleanup-read.ts:780 は現在、既知の Operation read Error をそのまま再送出し、未知の例外を安全な store message に変換する。明示 outcome をこの port と readCancelCleanup／readOperation でも保持し、ok/null は null、ok/record だけを既存 projection に渡し、4 種の失敗はそのまま伝播する。予期しない throw は直接 built-in Error の固定メッセージで処理し、DB 詳細を露出しない。serializer は projection のまま受け取り変更不要。
- 報告（未検証）: 観察と提案: src/control-server/persistence/project-dashboard-read-model-reader.ts:251 は cleanup projection を Promise.all で読む。失敗 outcome を null や空 Map にせず、現在の失敗伝播を保持する境界で直接 built-in Error に変換する。既存の Error.code が外部で観測される契約なら、その互換性を確認して固定の安全な値を付ける必要がある。認可・HTTP mapping の範囲外コードは未確認。
- 報告（未検証）: 観察と提案: src/control-server/runner-transport/runner-availability.ts:129 は既存 transaction 内で read し、null または cleanup 未完了のみ false とする。ok/null は従来の false、ok/record は従来の projection 判定にする。4 種の失敗 outcome は false にせず、その場で直接 built-in Error を投げて外側 transaction の失敗・rollback を保持する。失敗を PAUSED の正常応答に変えるのは既存挙動と異なる。
- 報告（未検証）: 必要な変更候補: dashboard-operation-read.ts、dashboard-cancel-cleanup-read.ts、project-dashboard-read-model-reader.ts、runner-availability.ts、および対象 unit／integration test。project-context.ts と dashboard-operation-read-serializer.ts は現時点では変更不要。指定 read scope 外に直接利用側や型付き fake が存在する可能性は排除できず、実装前に許可された範囲で参照検索が必要。
- 報告（未検証）: 必要な fake test: tests/unit/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts の identity guard／reject assertion を outcome assertion に更新し、入力不正、偽造 context、全 validator 系の不変条件違反、DB throw、偽の code を持つ DB throw、transaction 終了時 throw、不在と Task-only record、cleanup での各 outcome 伝播と予期しない throw の秘匿を確認する。Runner availability には各失敗が正常な false／AVAILABLE に変わらず外側 transaction を失敗させる fake test が必要だが、その既存 test path は指定範囲外で特定できていない。
- 報告（未検証）: 必要な integration test: tests/integration/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts の read 呼び出しを新しい成功 outcome に適応し、既存の durable observation、binding、read-only、snapshot の検証を維持する。対象 Ticket は専用 DB の skip なし検証を要求するが、本調査では実行禁止であり検証していない。
- 報告（未検証）: 未解決: 指定された参照範囲だけでは全直接 consumer、HTTP 上の Error.code／status 契約、Runner availability の既存 fake test、外側 transaction の全 mutation 前後関係を証明できない。また、要件・Ticket が参照する他の正式要件本文は read scope 外であり照合していない。これらの確認前に単純 return が全体で安全とは断定できない。

## Follow-up

- 実装担当は追加の参照検索範囲を確認し、公開エラー mapping と Runner availability の rollback を含む既存 fake test を特定する。
- 変更後、対象 fake tests と typecheck を実行し、Ticket の専用 DB integration は許可された別の検証工程で skip なしに確認する。
