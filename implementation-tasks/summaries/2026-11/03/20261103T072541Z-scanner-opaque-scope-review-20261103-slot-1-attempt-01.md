# scanner-opaque-scope-review-20261103 実行Summary

- Task: scanner-opaque-scope-review-20261103
- Worker: slot-1
- Attempt: 1233372c-d6f2-4686-98c4-8b172a772795
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-03T07:25:41.161Z

## 実行結果

Queue が受理する Date を含む record でも、現在のキャッシュ照合では同じ scope の再要求が BLOCKED になることをソース上で確認した。安全な解決には、送信時に認可された対象を再認可時に識別できる契約が必要だが、指定範囲の Project Scope Port はその根拠を提供していない。条件付きの最小設計と必要な検証を示す。

## 変更Path

- なし

## 検証

- git status --short -- src/execution src/transport src/artifacts tests/unit: 対象範囲に作業中の差分があることを確認。変更は行っていない。
- git diff -- src/artifacts/artifact-secret-send-retry.ts: キャッシュ認可と送信経路の差分を読み取り専用で確認した。
- 対象ソース、Unit Test、指定要件・正式 Ticket の静的照合: テスト、実装、ネットワーク接続はタスクの制約に従い実行していない。Date の再現はコード経路に基づく判断である。

## Findings

- 報告（未検証）: 【観察：受理される record】runner:src/execution/execution-slots-queue.ts:164-229 は、scope 自体を限定された data property に制約する。record のルートはプレーンな非配列オブジェクトで、scope と一致する own data property の projectId が必要だが、それ以外の内部値には一般的な JSON 制約を課さず、同じ参照を Project Scope gate に渡す。したがって record 自体が Date なのは不可だが、record のフィールドが Date、関数、Symbol、accessor、循環参照などを含むことは Queue 自体では一律に拒否されない。
- 報告（未検証）: 【観察：報告された回帰】runner:src/artifacts/artifact-secret-send-retry.ts:105-155 の scopeRecordValue は Date をプレーンオブジェクトでも配列でもないとして undefined にする。最初の送信は成功し得るが、保存される scope も undefined となり、同ファイル:196-233 の再要求は再認可前に BLOCKED を返す。成功済み entry は残るため、この再要求では重複送信は起きない。
- 報告（未検証）: 【観察：実入口の違い】自動送信は runner:src/transport/transport-session.ts:765-801 で snapshot と認可を行い、runner:src/transport/transport-session-artifact.ts:111-138,211-240 が元の record を snapshot 化した後、Scanner 用に ID から新しい record を構成する。この snapshot は内部 Date を拒否する。手動 Preview も runner:src/artifacts/artifact-secret-composition.ts:234-255,338-379 で ID から record を作る。したがって Date の問題は Queue と Scanner／retry の直接利用で成立し、自動 Transport が Date を受け入れるという意味ではない。
- 報告（未検証）: 【観察：認可とキャッシュ】Queue は実行時に現在の restore generation、Credential の ARTIFACT 権限、Project Scope の TASK_EXECUTE を確認し、record を gate へ渡す（runner:src/execution/execution-slots-queue.ts:467-526,607-634）。Scanner の authorizeScope は同じ Queue を使う（runner:src/artifacts/artifact-secret-scanner.ts:821-835）。retry は artifactId ごとの ownership と completed／uncertain map を持ち、成功または送信結果が不確かな場合に重複処理を抑える（runner:src/artifacts/artifact-secret-send-retry.ts:78-84,217-305,308-329）。
- 報告（未検証）: 【P1：現在の照合では異なる認可対象が一致し得る】runner:src/artifacts/artifact-secret-send-retry.ts:127-138 の記録値は、プレーンオブジェクトの prototype と property descriptor の属性を区別しない。Queue は Object.prototype と null prototype の両方を受け入れるため、gate がそれらを異なる対象として扱い、元の対象を拒否して変更後の対象を許可する実装では、同一 digest と判定され、元の scan と response が返り得る。実際の gate がその区別を行うかは、指定範囲からは確認できない。
- 報告（未検証）: 【P1：送信時の認可対象を固定できない】runner:src/artifacts/artifact-secret-send-retry.ts:87-103 は scope の外側だけを snapshot 化し、record は共有参照のままにする。Queue の認可後、非同期 scan 中に record が変わると、同ファイル:370 または :768 で保存される scopeIdentity は、認可時ではなく送信 callback 開始時の値になる。後続の before／after 比較だけでは、この取り違えを検出できない。
- 報告（未検証）: 【既存リスク：generation と入力】completed entry の型は scope の ID と digest だけを保持し、送信時の restore generation を保持しない（runner:src/artifacts/artifact-secret-send-retry-support.ts:111-118）。現在 generation の再認可が成功すれば、以前の generation の completion を返し得る。また cache hit は artifactId と scope だけで判定し、新しい body／metadata を照合しない（runner:src/artifacts/artifact-secret-send-retry.ts:217-225,318-327）。自動 Transport は成功結果なら現在の accepted message を返すため、同じ artifactId で内容が変わった場合の扱いも確認が必要である。
- 報告（未検証）: 【要件との対応】spec:requirements/05-local-runner.md:82-88 は同一送信データの直列処理、:137-143 は最新権限と重複処理防止を要求する。spec:requirements/09-interface-and-artifacts.md:222-228 と spec:implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-09-R3-pr94-artifact-serialization.md:29-46 は検査後の送信と同一 Artifact の重複防止を要求する。一方、任意の opaque record の等値や、同一認可済み record にキャッシュ結果を返す具体的な方法は定義していない。復旧は、本依頼の「既存機能を失わない」という条件と以前のキャッシュ挙動から必要であり、任意の未知値に対する等値仕様を要件から推定することはできない。
- 報告（未検証）: 【提案：認可側の根拠が得られる場合】runner:src/execution/execution-slots-queue.ts と runner:src/artifacts/artifact-secret-scanner.ts の内部経路で、Queue の認可時に、認可先が発行する不変の対象 identity／対象 revision と runner・generation の結び付きを取得する。runner:src/artifacts/artifact-secret-send-retry-support.ts と artifact-secret-send-retry.ts はその根拠を completion／uncertain entry に保存し、再要求時に現在の権限を再確認して、同じ対象であると確認できた場合だけ既存の scan／response を返す。権限が一度失効して後に復帰した場合も、同じ対象で現在許可されていれば復旧できるよう、対象 identity と現在の許可判定は分ける。判定不能・対象変更・generation 不一致では内容を返さず、completion／uncertain fence を維持して再送しない。record の新しい汎用シリアライズ方式は作らない。
- 報告（未検証）: 【提案の前提】現在の runner:src/transport/transport-session-contract.ts:282-285 は authorize(value): Promise<unknown> だけで、boolean の許可も Queue で受理される。認可時の対象を後から識別できる不変の根拠を保証していない。未知の mutable object の参照比較、Date だけの特例、一般的な clone／deep equality は、任意の gate が解釈する状態の同一性を保証しない。したがって上記は Port の意味を確認・拡張できる場合の設計であり、現契約だけで全 opaque record の安全な復旧を保証する完成案ではない。
- 報告（未検証）: 【追加検証案】runner:tests/unit/awop-09-09-secret-scanner-retry.test.ts に実 Queue と実 Scanner を使い、内部 Date を持つ同一 record の成功後再要求、権限失効と復帰、Date／record の変更、認可待ち・scan 待ち中の変更、generation 変更、並行要求を追加する。completed と uncertain、sendArtifact／sendCandidate／rescanAndSend で、非開示と送信回数を確認する。既存の循環参照・別オブジェクトの同値 record の挙動も維持する。手動・自動入口の回帰は runner:tests/unit/awop-09-09-secret-scanner-composition.test.ts と awop-09-09-automatic-artifact-snapshot.test.ts で確認する。
- 報告（未検証）: 【未解決：送信失敗の意味】runner:src/artifacts/artifact-secret-send-retry.ts:363-380,748-813 は send callback の例外を再試行する。例外が受信側の副作用後にも発生し得るなら、cache fence だけでは送信重複を保証できない。現在の Ticket は限定的な再試行も要求しているため、安全に再試行可能な失敗と結果不明の失敗、または受信側の冪等性の契約確認が必要である。

## Follow-up

- Project Scope gate が、同一 record の再認可で安定し、認可対象の変更を区別できる不変 identity／revision を提供できるか確認したい。提供できない場合は、opaque record の同一性と復旧範囲の正式な契約が必要である。
- 送信 callback の例外が「送信前に失敗した」と保証されるか、または受信側が同一送信を冪等に扱うか確認したい。
