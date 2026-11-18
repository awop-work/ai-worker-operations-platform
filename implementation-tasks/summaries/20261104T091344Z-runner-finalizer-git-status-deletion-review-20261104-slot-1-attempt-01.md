# runner-finalizer-git-status-deletion-review-20261104 実行Summary

- Task: runner-finalizer-git-status-deletion-review-20261104
- Worker: slot-1
- Attempt: 1e83710a-66ac-41d5-8251-bf1709774b66
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T09:13:44.255Z

## 実行結果

静的評価では、信頼された成功 Git 観測を使い、欠損候補を hash 前に除外する方式は既存 process-ports 内で実現可能と判断する。前回 Summary の「hash 失敗原因の識別には専用 capability が必要」という指摘は、その失敗を解釈する方式には当てはまるが、hash 自体を呼ばない本候補について helper が必要な証拠にはならない。ただし、Git 観測の繰り返しは原子的な snapshot や mutation 排他を保証しない。実装・実 Git 検証は未実施。

## 変更Path

- なし

## 検証

- 指定されたソース、テスト、要件、Ticket、前回 Summary の静的確認: 実施。契約に従い、テスト、Git コマンド、外部接続は実行していない。

## Findings

- 報告（未検証）: 観測事実: src/finalizer/process-ports.ts:139 は porcelain v1 -z の destination と rename/copy の旧 path を取り出すが、XY を区別せず D または R を missingAllowed に集約する。:273 は index と変更 path を統合し、:445 は mode を先に取得し、:553 は全 path を hash する。missingAllowed は現在の hash 失敗を許容せず、削除でも UNKNOWN になり得る。
- 報告（未検証）: 観測事実: 同ファイル :214 の v3 は sorted mode・path・Git object ID を長さ付きで hash し、status/index 状態そのものを含めない。:624 は add 前後に Worktree を再観測し、staged index digest を commit 前に照合し、commit tree と clean Worktree を commit 後に照合する。src/finalizer/git-finalizer.ts:850 も検証 Snapshot と前後の観測を照合する。requirements/04-workflow.md:176-190 と正式 Ticket の :28-32 は検証内容と commit 対象の一致を要求する。
- 報告（未検証）: 提案: status の XY、path の役割、重複 record を保持し、stage 0 index と組み合わせる。Y=D は index にある tracked path の Worktree 削除候補、X=D は index から除かれた候補として扱う。rename の旧 path は別候補、destination は通常の存在 path として扱い、copy の旧 path は削除候補にしない。同一 path の ?? など再出現 record を除外候補より優先し、存在する path の mode と hash を取得する。矛盾、競合 stage、不正・未対応 record は UNKNOWN とする。status が見せない ignored path は通常の add --all が対象とする集合との整合を実 Git で確認する必要がある。
- 報告（未検証）: 反例: staged delete の後に同じ path を未追跡で再作成すると、D record だけを根拠に path を除くと再作成ファイルが digest から落ちる。unstaged delete は index に残るため、単に index を hash すると失敗する。rename の旧 path は消えていても再作成され得て、destination は存在を検証する必要がある。copy の旧 path は残るため R と同様に除いてはならない。type または実行 bit の変更は mode を保持し、v3・staged tree・commit tree を一致させる必要がある。
- 報告（未検証）: 競合上の限界: 最初の status が削除を示した後に path が復元されれば、再 status が変化を示す場合は UNKNOWN にできる。しかし削除→復元→再削除の ABA や、最終観測後から git add までの変更は、同じ status/index/HEAD の前後比較だけでは検出を保証できない。さらに複数ファイルを順に hash する間の変更は、同じ porcelain 表示のまま混成 digest を作り得る。したがって本方式は既存の繰り返し検証と staged tree 照合の範囲で安全停止を強化できるが、原子的な Worktree snapshot や commit 前の競合完全排除を主張できない。後者が追加要件なら別途排他または snapshot capability が必要であり、現要件の解釈だけから native helper を必須とは断定できない。
- 報告（未検証）: 失敗の扱い: 削除候補以外の存在 path の hash、mode、status、index、HEAD、branch の実行失敗、不正出力、timeout、signal、spawn や filter の失敗は UNKNOWN または既存の認証安全停止とし、例外の任意 property や hash 失敗を欠損証拠にしない。候補除外時は hash されないため、その存在しない path の仮想的な filter 失敗を検出したと主張しない。再観測では少なくとも HEAD・branch・status・index と、mode 判定に使う diff を照合し、不一致は停止する。
- 報告（未検証）: 互換性上の未解決事項: Git の設定、ignored/untracked、symlink、gitlink、sparse/skip-worktree、rename/copy 検出、filter および特殊 path に対する status・mode・hash と add --all の対応は静的解析だけでは確定できない。未対応や曖昧な状態を UNKNOWN にする保守的実装は可能だが、全 repository 状態への完全対応は実証されていない。workflowContent を持つ binding は別 digest 経路を優先する（src/finalizer/process-ports.ts:534）。
- 報告（未検証）: 必要な fake 検証: staged/unstaged deletion、staged deletion と ?? 再出現、rename の旧・新 path と旧 path 再出現、copy、type/mode、status/index/diff の途中変化と ABA の限界、各 process・filter・認証・不正出力・偽例外、binding 失効を含める。存在 path は hash し欠損候補は hash しないこと、削除後と同じ clean 内容の v3 一致、add 前後・index・commit tree の一致、失敗時の後続 mutation 抑止を確認する。tests/finalizer/git-finalizer.test.ts:626 の既存 fake は欠損 hash 失敗後の成功を期待しており、方式変更に合わせた再設計が必要。
- 報告（未検証）: 最終 grouped real Git 検証案: 一時 repository で staged/unstaged deletion、再作成、rename/copy、ignored path、mode/type、symlink、filter 成功・失敗をまとめて実施し、status -z と index の実出力、Worktree v3、add 後 index、commit tree、clean 後 digest の対応を確認する。観測間の復元・再削除や mode/content 変更も注入し、検出可能な変化と ABA の残余限界を記録する。これは将来の検証案であり、本レビューでは実行していない。

## Follow-up

- 実装時に、Git の実出力と設定ごとの対応範囲を grouped real Git 検証で確定し、未対応状態は安全停止する。
- 原子的 snapshot または並行変更の完全排除が要求される場合は、その保証範囲と排他条件を別途明確にする。
