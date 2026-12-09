# review-g2-implementation-map-done-f9c1ecf 実行Summary

- Task: review-g2-implementation-map-done-f9c1ecf
- Worker: slot-2
- Attempt: 7e8b6c21-a3bf-4e49-beb1-feb9af964a63
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:49:49.791Z

## 実行結果

静的調査では、Phase 1のIntegration ConfirmationがMap未同期でもDONEを許し、既存のbaselineMapUpdated値を保持する経路を確認した。ただし、指定されたRust HTTP–DBテストにはfalseと既存CURRENT Map Versionの保持を同時に検証するassertionがなく、実DBでの達成は未証明。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: Control PlaneのHEADは3b8ce9681b0e376e10e9998071073d170d0bdc92、treeはce546746cb9762a0b8bcbb5063664283bc2466f5。指定された識別子と一致。対象ファイルに未コミット差分なし。
- git rev-parse HEAD: 仕様リポジトリは1b4d7967a89e55a57ed8a07c58ef19822430d8a9。対象要件・Ticket範囲に未コミット差分なし。
- 静的ソース・テスト・CI設定の照合: 契約に従いテスト実行、DB接続、外部接続は行っていない。

## Findings

- 報告（未検証）: 要件: spec@1b4d7967a89e55a57ed8a07c58ef19822430d8a9 の requirements/04-workflow.md:231 および :249–253 は、通常の最終構成ではBaseline Map更新をDONE条件とする一方、Phase 1ではVerifier・Evaluator、Commit／Remoteとの一致、Finalizer、統合Evidence、未解決Human Gateなしを必須とし、baselineMapUpdated=falseと既存Map Versionを保持すると定める。
- 報告（未検証）: 静的な実装上の見通し: control-plane@3b8ce9681b0e376e10e9998071073d170d0bdc92 の crates/awop-control-plane/src/workflow.rs:124–133 はbaseline_map_updatedをDONE判定に含めない。同ファイル:160–175にはfalseでもDONE可能な単体テストがある。browser_integration_confirm.rs:230–325は現在のTask、実行、Evidence、Human Gate、必須Artifact等を確認し、条件のintegrationConfirmedだけをtrueにしてTaskを更新する。確認した関数内にはMap更新SQLがなく、falseの保持とMap不変が見込まれるが、これは静的な推論である。
- 報告（未検証）: 既存のHTTP–DB assertionの不足: 同コミットの crates/awop-control-plane/tests/browser_auth_http.rs:1185–1207 の正常FixtureはbaselineMapUpdated=trueで開始する。:1303–1385は実行状態・必須Artifact・Human Gateによる拒否時の保存状態を確認し、:1428–1441は成功時のHTTP 200、DONE、version、integrationConfirmed、履歴、監査をDBから確認する。しかし成功後のbaselineMapUpdated値やCURRENT Map Versionはassertしていないため、Phase 1のfalse保持とMap保持はこのテストから実証できない。
- 報告（未検証）: 別経路のDBテスト: crates/awop-control-plane/src/map_incremental_application_write.rs:140–170 と :469–496、:535–556、:580–590 はMap適用側のrecord_baseline_conditionを直接呼ぶテストで、Map更新後にbaselineMapUpdatedをtrueへ進める経路である。Integration Confirmation HTTP経由でfalseを保持する証拠にはならない。
- 報告（未検証）: CI選択: .github/workflows/ci.yml:113 の通常cargo testだけではignored DBテストは実行されない。一方、:160–164で隔離PostgreSQLを準備し、:309–315でbrowser_auth_httpのignoredテストを選択している。browser_auth_http.rs:115–116、:217のsession_http_matches_cookie_csrf_and_persisted_transition内から既存確認シナリオが呼ばれる。これは設定上の選択であり、当該HEADでCIが成功した証拠ではない。

## Follow-up

- 最小の追加検証案: 既存の正常Confirmation Fixtureを再利用し、baselineMapUpdated=false、他のDONE条件はtrue、統合EvidenceとCURRENT IMPACT Mapが存在する単一の独立HTTP–DBケースを設ける。POST直前と直後のCURRENT MapのID・version_numberを取得し、HTTP 200、保存されたDONEとintegrationConfirmed=true、baselineMapUpdated=false、およびCURRENT MapのID・version_numberの一致をassertする。既存の拒否・trueケースを再実行せず対象ケースだけを実行できる形にし、CIのignored DB選択にも含める。
- このケースの実DB結果と当該HEADのCI実行結果は未確認。
