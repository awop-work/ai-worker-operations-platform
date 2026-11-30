# cp-local-dashboard-field-differential 実行Summary

- Task: cp-local-dashboard-field-differential
- Worker: slot-2
- Attempt: 4e3512c3-b998-441f-ab0e-7b9fab6bf5f4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T13:01:54.853Z

## 実行結果

指定経路のソースと既存の統合テスト入力を比較した。Human Gate の表示・権限条件に具体的な差があるが、実 DB での再現と、その差を修正すべきかの判定は未確認。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・要件・既存テスト調査: 実施。DB 接続とテスト実行は行っていない。

## Findings

- 報告（未検証）: 【確認した差】旧版は project 内の Human Gate を取得し、Task ごとの最新 Gate を dashboard の humanGates と Task の humanGate に含める。一方 Rust は MAP_CHANGE_APPROVAL、MAP_CHANGE_SET_BEFORE_DONE、または target.kind が MAP_CHANGE_SET の Gate に限り、現在の Map Version に紐づく Change Set の存在と閲覧者条件を追加する。したがって、同一 Task に他の Gate がなく、該当 Gate の対象 Map Version が CURRENT でない場合、旧版は Gate を返すが Rust は humanGate: null、humanGates: [] とする。根拠: src/control-server/persistence/project-dashboard-read-model-reader.ts:617、src/control-server/persistence/project-dashboard-read-model-mapping.ts:590、crates/awop-control-plane/src/browser_dashboard_details.rs:196。
- 報告（未検証）: 【確認した差】上記 Map 関連 Gate の閲覧者判定は Rust では currentApproverId のみを参照するが、旧版の Gate 投影と Rust の approver 読取自体は approverId、approverUserId、assignedApproverId も受け付ける。例えば CURRENT な対象 Change Set があり、reason に approverId のみが入り、閲覧者がその承認者で Task Assignee でも Admin でもない場合、旧版は Gate を返すが Rust は除外する。ただし、この形式が現行の Map Change Approval で生成されるかは未確認。根拠: src/control-server/persistence/project-dashboard-read-model-mapping.ts:566、crates/awop-control-plane/src/browser_dashboard_details.rs:143、同:209。
- 報告（未検証）: 【提案・未確定】上記の形式と履歴の有効性を正式 Ticket・現行 producer と照合したうえで、必要なら Rust の Gate 選択・認可条件を修正候補とする。旧版の結果を無条件に正解と扱わない。requirements/09-interface-and-artifacts.md:50 は承認画面の詳細を現在の承認者、Assignee、未割り当て OPEN Gate の Admin に制限しており、古い対象や無関係な閲覧者への公開は慎重に判断する必要がある。
- 報告（未検証）: 【回帰試験候補】専用 Test DB で CURRENT と非 CURRENT の対象、currentApproverId と別名フィールド、Assignee・承認者・無関係な参加者・未割り当て OPEN Gate の Admin を組み合わせ、dashboard と Task 詳細の humanGate／humanGates を確認する。期待値は現行 producer と要件の確認後に確定する。複数 Gate がある場合は、除外後に別の Gate が選ばれ得る点も確認する。
- 報告（未検証）: 【比較済み・修正根拠なし】既存統合テストの CONFIRMED VALIDATION 入力は、旧版と Rust の双方が validationResults 配列へ投影する分岐を持つ。Draft PR も両者が最新コマンドを選び、成功結果と URL を検査する。現時点で null／空の具体差を確認していない。根拠: tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts:112、src/control-server/persistence/project-dashboard-read-model-integration-mapping.ts:528、crates/awop-control-plane/src/browser_dashboard_details.rs:332、src/control-server/persistence/project-dashboard-read-model-mapping.ts:385、同 Rust:14。
- 報告（未検証）: 【未確認】全フィールド、実際の保存データ、全ロール組み合わせ、旧版と Rust の HTTP 応答の実行比較は網羅していない。差が見つからなかったフィールドを同等と確定することはできない。

## Follow-up

- Map 関連 Gate の現行 producer と正式 Ticket を確認し、別名 approver フィールドおよび非 CURRENT 対象が有効な入力か判定する。
- 許可された専用 Test DB で候補ケースを再現し、要件に沿った期待値を確定する。
