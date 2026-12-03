# review-dashboard-role-and-gate-consumers-dec03e 実行Summary

- Task: review-dashboard-role-and-gate-consumers-dec03e
- Worker: slot-1
- Attempt: e4ceaa4a-4c0d-4e71-a893-8539d3dda831
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T17:35:41.097Z

## 実行結果

固定旧版 26d9455 と Rust 81a55d6 の指定範囲を、既存の比較結果と照合した。レビューは完了したが、同一保存行での複数 Gate のロール別件数と、同一 Runner に複数 Task がある場合の選択結果には具体的な未実測入力が残る。

## 変更Path

- なし

## 検証

- 指定版の git show と parity 資料の読み取り: 両コミットを確認。製品の実行、DB操作、外部接続は行っていない。

## Findings

- 報告（未検証）: 【同じ責務を実測済み】project-dashboard-read-model-reader.ts の公開入口と権限境界: project-read-access.tsv:51–57 は同一保存データについて管理者、依頼者本人、別メンバー等の Dashboard GET の応答全体の一致を記録する。project-read-access.md:27,68 は旧 readDashboard/readTask の構成と Rust browser_dashboard.rs:83,91,291 を対応付ける。ただし、この比較の行だけから複数 Gate の件数や複数割当の選択は確定できない。
- 報告（未検証）: 【具体的な未確定入力あり】project-dashboard-read-model-mapping.ts の gateMap と reader の集約: 旧版 mapping.ts:608–671 は有効な現在承認者と閲覧者の一致から awaitingCurrentUser を作り、reader.ts:843–849 は Task ごとに選んだ Gate を並べる。Rust browser_dashboard_details.rs:178–273 は Map Gate の表示条件に担当者・有効な承認者・未割当 OPEN Gate の管理者を使い、最新順で Task ごとに一件を選ぶ。browser_dashboard.rs:440–448 はその Gate を一覧化する。PROJECT_ADMIN と MEMBER が同じ複数 Gate 行を読む場合について、各 Gate の表示・awaitingCurrentUser と一覧件数を個別に示す既存実測は確認できなかった。ロールだけで承認待ち件数を決めるとは結論できない。
- 報告（未検証）: 【差を確定、追加入力あり】project-dashboard-read-model-reader.ts の Runner 集約: 旧版 reader.ts:821–840 は Task を更新日時降順、同時刻は localeCompare で並べ、同一 Runner の最初の Task を選ぶ。Rust browser_dashboard.rs:425–432,482 は同様に最初の Task を選ぶが、同時刻の ID 順は SQL の C 照合。project-read-access.md:62–64 と dashboard-task-update-order.tsv は同時刻の大文字・記号・日本語等の5条件で Task 順の差を実測済み。両 Task が同じ Runner を指すと選択 Task も変わり得るが、その組合せ自体の実測は確認できなかった。
- 報告（未検証）: 【差を確定】map-change-approval-reader.ts と reader.ts:295,311 の承認欄: map-domain-comparisons.md:59–70 は固定版と同じ保存行の比較で、過去 Map 版の証跡、変更セットが APPROVED のまま Gate が開いている場合、依頼者と担当者が同一で現在役割が REQUESTER の場合に表示差を記録する。257件の証跡では旧 GET が503、Rust が承認欄を省いて200。後二者の状態が通常操作から生成されるかは未確認。
- 報告（未検証）: 【差を確定】project-dashboard-read-model-integration-mapping.ts: integration-artifact-requirements.md:42–48 と dashboard-integration-display.tsv は47条件を比較し、要約 JSON の projectId/taskId が明示的 null または空文字の4条件と日時表記3条件で差を記録する。40条件は JSON 全体が一致した。Rust側は製品ソースから取り出した DB取得後の関数群での比較であり、全条件の公開 HTTP 実測ではない。
- 報告（未検証）: 【具体的な未確定入力あり】project-dashboard-read-model-selects.ts は読取列の定義であり、reader・mapping の比較に含まれる。project-read-access.tsv:51–57 と map-domain-comparisons.md:59–70 は対象列を使う公開表示の一部を実測するが、選択列すべての異常値や欠落について同等性を示すものではない。特に同一 Task に複数 Gate があり、最新 Gate の状態・担当・Map 対象条件を変える入力が残る。
- 報告（未検証）: 【同じ責務を実測済み、範囲限定】旧 unit test awop-09-03-c0-i1-project-dashboard-read.test.ts:414,499 は構成と安全な Dashboard 投影の旧版側の根拠。remaining-sources-selected-old-cases.tsv:118–120 は呼び出された旧関数を記録し、project-read-access.md:68 は旧試験18件の成功を記録する。旧単体試験の成功のみでは Rust との同等性は証明しない。

## Follow-up

- 必要なら同一試験データで PROJECT_ADMIN と MEMBER を切り替え、同一 Task の複数 Gate の状態・担当・Map 対象を変えたときの humanGates、awaitingCurrentUser と件数を両版で比較する。
- 同一 Runner に紐付く複数 Task の更新時刻を同一にし、localeCompare と C 照合で順序が逆になる ID を使って、両版の runners[].taskId を比較する。
