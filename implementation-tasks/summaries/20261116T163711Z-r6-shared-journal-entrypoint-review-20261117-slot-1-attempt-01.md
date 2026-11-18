# r6-shared-journal-entrypoint-review-20261117 実行Summary

- Task: r6-shared-journal-entrypoint-review-20261117
- Worker: slot-1
- Attempt: 6528efdd-0f72-48d1-a7fe-df7d76e8b3b2
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-16T16:37:11.321Z

## 実行結果

同一 Journal ファイルを使う別インスタンス間には排他がなく、候補 patch の no-mutation marker はその構成では信頼できない。通常の installed service は一つの Remote Cancel loop と Journal を所有するが、standalone entrypoint は同じ既定ファイルに別 Journal を作れる。両者が実運用で同時起動されるかは、指定された読み取り範囲だけでは確定できない。

## 変更Path

- なし

## 検証

- 指定されたソース、候補 patch、再現コードの読み取り: 完了。制約に従いテスト、再現コード、サービスは実行していない。

## Findings

- 報告（未検証）: 観測: installed service の `service` 分岐は localCli を有効にして host を起動する（runner/src/runtime/main.ts:1517）。host は Remote Cancel loop を一つ作り、既定で state directory の remote-cancel-operation-journal.json を渡し、Task transport の currentSession を Session source とする（runner/src/runtime/remote-cancel-production-host.ts:1937、1972、2014、2139）。Task 用 Journal は別ファイルである（同:1150）。
- 報告（未検証）: 観測: local CLI socket は既存 socket の接続確認と listen により、同一 directory の通常の installed host の重複起動を抑えるが、loop 作成後、Session 起動前に取得され、host 終了時に閉じられる（runner/src/runtime/runner-cli-bridge.ts:58、161、164、runner/src/runtime/remote-cancel-production-host.ts:1937、2024、2110、2143）。これは Journal 自体のロックではなく、localCli を使わない standalone には適用されない。
- 報告（未検証）: 観測: 公開された runRemoteCancelProductionEntrypoint は socket を取得せず loop を作る（runner/src/runtime/main.ts:876）。createRemoteCancelProductionLoop は Journal が注入されなければ呼び出しごとに新規作成し、既定では installed host と同名の Journal ファイルを使う（runner/src/runtime/remote-cancel-loop.ts:265、295）。host にも注入 Journal を用いた Remote Cancel 専用の旧 host/test 分岐がある（runner/src/runtime/remote-cancel-production-host.ts:1829）。したがって同一ファイルへの別インスタンス構成は API 上可能だが、通常の配布起動でその standalone が別途起動されることは確認できていない。
- 報告（未検証）: 観測: 各 loop は pending Journal command を claim より先に実行し、claim 取得済みであることをローカルの再実行条件にしていない（runner/src/runtime/remote-cancel-loop.ts:145、208、220）。installed loop は Task Session の変化をローカルで検出する一方、standalone で sessionSource がない場合の isCurrent は abort 以外を確認しない（同:169、192）。server claim は transaction の row lock と期限で同時発行を抑えるが、期限後は再 claim でき、Result は現在の attempt・期限・権限を照合する（control-plane/src/control-server/persistence/remote-cancel-handoff-repository.ts:517、562、589、642）。claim 失効や Session 更新が、既に開始した外部プロセスを停止する保証はこの範囲にない。
- 報告（未検証）: 観測: Journal の mutationQueue は createOperationJournal 呼び出しごとのメモリ内キューであり、read-modify-rename を別インスタンス間で直列化しない（runner/src/journal/operation-journal.ts:279、298、314、351）。両者が不存在を読めば両方が NEW を受け、finalizer はそれぞれ mutation を許可する（同:355、365、runner/src/cancel/remote-cancel-finalizer.ts:578）。原子的 rename はこの判定の排他ではない。
- 報告（未検証）: 観測: 再現コードは同じ temporary Journal に対し二つの独立インスタンスを作り、最初の二つの read に ENOENT を強制し、同一 command と常に true の Session 判定を直接渡す。一方の binding 失敗と他方の fake close をゲートで重ねる（再現ファイル:14、64、77）。これは Journal 境界の競合を示す決定的な人工構成であり、実 Session、server claim、installed socket を通る本番再現ではない。提示コードは binding rejection を assert するが、close 回数や replay 結果は出力するだけで assert しておらず、今回その出力も検証していない。
- 報告（未検証）: 判断: 候補 patch は binding 不可の NEW 結果に remoteMutationStarted:false を保存し、replay 時に marker と command を照合して既知の remote 状態なら保存結果を返す（runner-r6-binding-replay-v4-20261117.patch の finalizer hunks）。単一 Journal インスタンスでは NEW は一つだけで、候補の DUPLICATE binding 失敗抑止と mutation 禁止により、この marker はその Journal を通る同一 operation の実行について根拠を持つ。別インスタンスが同時に NEW を得た場合、marker は保存側の実行しか表さず、別側の mutation を否定できない。remote の既知状態を読むだけでは mutation の有無や原因は証明できない。
- 報告（未検証）: 提案: 現に確認できる最小の安全境界は、同じ Journal ファイルと operation を処理する全 Remote Cancel 実行者が、一つの所有 loop・一つの Journal インスタンスに限定される構成である。server claim や socket 単独をその代替保証とは扱わない。

## Follow-up

- 配布・ホスト側で standalone entrypoint の呼び出し元と installed service との同時起動可否を確認する。指定 read scope 外のため今回未確認。
