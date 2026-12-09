# g1-current-release-contract-audit 実行Summary

- Task: g1-current-release-contract-audit
- Worker: slot-1
- Attempt: 53687089-fd13-478d-a4fb-31222c1eb1dc
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-06T06:13:09.176Z

## 実行結果

CP Staging の配布記録と checkout は 7712161 で一致した。Runner 0.2.2 は記録上、マージ済み 6db0c39 と同じ製品ソースであり、候補 6c62899 は 6db0c39 と同じ Git tree を持つ。ただし、配布 source 3f7d666 を示す独立した配布記録は指定された読取範囲では確認できなかった。

## 変更Path

- なし

## 検証

- git show -s --format=%H\ %T: CP 7712161 の tree は ccbfb1f493e97d08ea599ad801c68869af5eb33e。Runner 6c62899 と 6db0c39 は共通 tree 2cca80ef6b9fb40546c3f2fd084088e442e4754e、3f7d666 は別 tree 81bbef5513121d9e60d505acfbe3b96ce1fba9f7。Protocol checkout は 9211f9b、Web checkout は 083ff94。
- git status --short -- <対象の契約ファイル>: CP、Runner、Web の対象ファイルに未コミット変更なし。Protocol の contract-revision.json は変更あり。

## Findings

- 報告（未検証）: 観測: staging-local/release/accepted-release.json と implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-02/20261206T044055Z-coordinator-staging-rust-deployment.md は、成功した CP Staging 配布の source を 7712161c38fddcaf1b32975502d95f97881ef38f と記録する。対応する checkout の crates/awop-control-plane/Cargo.toml は Protocol b597a4c9740b9072183f6d0a4fca5a33e1a1ea35 を指定する。これは記録された配布 source の固定先であり、現在稼働中の版を再確認した結果ではない。
- 報告（未検証）: 観測: 同 Summary は署名・公証済み Runner 0.2.2 がマージ済み Runner 6db0c39a6bd9dbc8fdddd6554a54638316c638e6 と同じ製品ソースを使うと記録する。候補 6c62899ab9792e64544d2ccd616b10608d777e99 は 6db0c39 と Git tree が同一。3f7d6666217a3683dcd56419f53f4327308401bd は別 tree で、候補との差は CI とテストの4ファイルにある。両 commit の crates/awop-runner/Cargo.toml は Protocol b597a4c9740b9072183f6d0a4fca5a33e1a1ea35 を指定する。
- 報告（未検証）: 観測: Web のローカル checkout 083ff941dacca91d8f793c5b18ef40dfcac003c0 では package.json と package-lock.json がともに Protocol a716dbb4c07967feb1737922408bedfc794b4164 に固定されている。これはローカルの固定先であり、現行配布 Web の固定先としては確認できない。
- 報告（未検証）: 観測: Protocol 候補 9211f9b2a5e07a2cd6e83e883581a29e91f9c120 の commit 内 contract-revision.json は specificationDigest e07b91d28e0dc4084c34664dff28712f9fd2554034c8892e687f6655ab10912b を示す。同ファイルの未コミット作業内容は digest が 369e522684461c9f479a64414d430333deed431b2eab790bbeec1ad8ba568e44 に変更されている。候補や未コミット内容を配布済みとは扱えない。
- 報告（未検証）: 観測: docs/migrations/rust/baseline.json の M0 記録は Staging source を CP cc9e7d097a3e0649948af8f4f823b9c66e8d9f1d、Web 4c61fc2e5d970cf08b64af099582e43bc7599a9c とし、Protocol 比較器を 11c5bc6ea5aac5b6b335536417daa01259e966be とする。当時の Runner は配布・導入なしと記録されている。
- 報告（未検証）: 未解決: M0 基準以後の全追加変更、現行 Web の配布 source と依存、実配布 Runner の source を 3f7d666 と特定する独立記録は確認できていない。したがって M0 と G1 の配布時の差分をゼロと推定できない。

## Follow-up

- Runner 0.2.2 の配布 source が 3f7d666 であることを示す既存記録、および現行 Web の配布記録を指定された読取範囲に追加できれば、残る対応付けを確認できる。
