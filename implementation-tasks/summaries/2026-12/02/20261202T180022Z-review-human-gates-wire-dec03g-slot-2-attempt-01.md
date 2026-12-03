# review-human-gates-wire-dec03g 実行Summary

- Task: review-human-gates-wire-dec03g
- Worker: slot-2
- Attempt: c747bc45-f8e9-4f05-a648-f833698c57a5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T18:00:22.946Z

## 実行結果

旧26d9455の一覧・判断・再提出入力と、Rust 81a55d6の対応処理および既存の新旧比較資料を照合した。通常の判断と記録には対応経路があるが、BOM付きJSONとダッシュボード表示に既存資料で確認された差がある。画面実装、POSTの接続処理、個別の既存テストは指定された読取範囲外のため確認できず、全経路の照合は未完了。

## 変更Path

- なし

## 検証

- git show 26d9455:<指定された旧2ファイル>; git show 81a55d6:<指定されたRust 3ファイル>: 読取成功。各版の入力解析、一覧処理、判断・再提出の記録処理を静的に確認した。
- 指定されたhuman-gate-transitions.md、human-gate-transitions.tsv、dashboard-human-gates-by-role.tsvの読取: 既存の比較結果を確認した。今回DB接続や試験の再実行はしていない。

## Findings

- 報告（未検証）: 【確認事実・一覧】旧route-implementation.ts:455のhandleGetは認証・Project閲覧認可後に一覧を取得する。Rust browser_gates.rs:465のvisibleと:487のreadは認証、Project閲覧認可、担当者・Task担当者・未割当Gateの管理者向け可視性を扱い、:419のprojectionが判断対象、選択肢、証拠、担当者、履歴、版を返す。human-gate-transitions.mdは70操作後の同一DBからの一覧比較一致を記録する。ただしダッシュボードの別経路は下記の差がある。
- 報告（未検証）: 【確認事実・承認／却下】旧route-input.ts:376のparseHumanGateBrowserOperationInputはchoice、expectedVersion、commentを検査する。Rust human_gate_decision.rs:21のparseと:95のdecideが対応し、:255でGateを更新、:260で決定、:285で監査を記録する。human-gate-transitions.tsvの通常の承認・却下、再送、版境界、保存失敗と復旧後の再試行は新旧一致と記録されている。
- 報告（未検証）: 【確認事実・差し戻し】旧route-input.ts:397はcommentと任意の必要証拠・不足情報・必要作業・再提出条件を受け付ける。Rust human_gate_decision.rs:33–40、:62–83がこれらを解析し、decideがGate・決定・監査を更新する。human-gate-transitions.tsvでは条件付き・条件なしの差し戻しと、再提出前の承認拒否が新旧一致している。入力境界には差があり、旧:354の必要証拠は安全な文字列として解析する一方、Rust human_gate_decision.rs:70–77はsafe_idを要求する。空白を含む文字列などの最終HTTP応答や保存の差は、後続処理と実行結果が読取範囲にないため未確定。
- 報告（未検証）: 【確認事実・エスカレーション】旧route-input.ts:435はtargetApproverIdと任意commentを解析する。Rust human_gate_decision.rs:42–45、:129–160は担当者変更、未割当Gateの管理者による割当、および対象者の有効な所属を扱う。human-gate-transitions.tsvには担当交代、条件の引継ぎ、担当の未割当化の新旧一致が記録されている。すべての拒否条件は比較資料だけでは網羅できない。
- 報告（未検証）: 【確認事実・再提出】旧route-input.ts:466は文字列または構造化証拠、版、条件充足を受け付ける。Rust human_gate_resubmit.rs:19のResubmission::parseと:163のresubmitが対応し、:194でGate、:207で決定、:226で監査を記録する。human-gate-transitions.tsvには必要証拠の不足、証拠の提出・差し替え・混在、再送、再提出後の承認または却下の比較がある。重複証拠IDはRustの:47–67で拒否されるが、旧側の後続処理を確認できず、最終的な互換性は未確定。
- 報告（未検証）: 【確認事実・入力差】human-gate-transitions.mdと同.tsvによれば、UTF-8 BOM付きの承認JSONは旧版が200で決定と監査を保存し、Rustは400 HUMAN_GATE_REQUEST_INVALIDで未変更だった。通常のWeb画面が送るJSONでの承認は両版とも成功したと記録されている。
- 報告（未検証）: 【確認事実・画面表示差】dashboard-human-gates-by-role.tsvによれば、承認対象が現在と異なるMap版の場合、MEMBERとPROJECT_ADMINの双方で旧版はGateを1件表示し、Rustは0件だった。同一Taskに新しい旧Map版の未決Gateがある条件でも表示対象と本人の承認待ち件数が異なる。資料はHTTP本文の比較であり、実際のブラウザ操作や画面実装は確認していない。
- 報告（未検証）: 【既存検証の範囲】human-gate-transitions.mdは各版35操作中34操作の一致、保存失敗時のロールバック、同版の承認・却下の競合15回を報告する。比較資料は既存証拠であり、今回の独立した実行結果ではない。個別テストのファイル名・関数名、POSTの認証・CSRF・Transaction開始とcommit、画面からの送信接続は指定ファイルから特定できない。

## Follow-up

- 全操作の既存試験と画面からDB更新までの接続を確定するには、旧POSTハンドラ、Rust human_gate_write.rs、該当テスト、WebのHuman Gate画面・ダッシュボード実装を読取範囲に追加する必要がある。
- 必要証拠の文字列および重複証拠IDの入力差は、旧後続処理と既存試験を確認してから最終的な互換性を判断する。
