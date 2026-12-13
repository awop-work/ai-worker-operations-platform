# Rustの実装・レビュー・移植

## 実装

- 関数の引数は利用方法で決める。たとえばパーサーが呼び出し中にバイト列を読むだけなら `&[u8]` で足りる。バッファを引き取って保持するなら、所有値を受け取ると呼び出し側からそのまま渡せる。公開済みのシグネチャを変える場合は利用側の契約も確認する。
- 数値や文字列の変換が失敗し得るときは、呼び出し側が扱える `TryFrom` や `Result` を選ぶ。たとえば大きな件数を小さい整数型に変換する箇所では、上限超過時の挙動を決めてから実装する。
- ロックや一時リソースの有効期間はガードを保持するスコープで表す。`let _ = …` で取得結果を即座に破棄していないか、逆に不要なI/Oやコールバックまでガードを保持していないかを見る。

## レビュー

差分を通る入力と呼び出し元をたどり、どの条件で何が起きるかを示す。たとえば、空の応答を添字で読んでpanicする経路、`Eq` で等しいキーに異なるハッシュ値を与えて検索に失敗する実装、ロックを保持したまま同じロックを取り得る処理を呼ぶ経路を確認する。指摘には該当箇所・影響・修正案を添える。PRの判定と報告形式は[AWOPのPRレビュー規約](../../awop-pr-review/SKILL.md)に従う。

## 移植

1. 元の実装を呼ぶ側と既存テストから、外から観測できる挙動を拾う。対象に応じて、同順位の並び順、空入力、整数境界、失敗時の出力、再試行で起きる副作用を確認する。
2. 移植元の既存ケースをRust側でも使う。新旧を動かせる場合は同じ入力で結果を比較し、旧版を撤去済みの場合は保存済みのfixtureや契約テストを基準にする。AWOPで維持する公開API・永続形式と既存検証は[移植の互換性記録](../../../../research/migrations/rust/compatibility-matrix.md)で確認できる。
3. 外部契約を保ちながら内部表現を選ぶ。たとえばTypeScriptの省略フィールドと明示的な `null` に別の意味がある更新APIでは、片方を「維持」、他方を「消去」とする挙動をテストで区別する。両方を同じ `None` として処理すると更新結果が変わる。

BeautifulRustの固定版をもとに、AWOPで使う判断を抜粋・再構成した。[実装の出典](https://github.com/morganlinton/BeautifulRust/blob/fa02f3bc3830db786f7f27436313d23bee349a7d/skills/rust-best-practices/SKILL.md)・[レビューの出典](https://github.com/morganlinton/BeautifulRust/blob/fa02f3bc3830db786f7f27436313d23bee349a7d/skills/rust-review/SKILL.md)・[移植の出典](https://github.com/morganlinton/BeautifulRust/blob/fa02f3bc3830db786f7f27436313d23bee349a7d/skills/rust-port/SKILL.md)・[MITライセンス](beautiful-rust-LICENSE.txt)
