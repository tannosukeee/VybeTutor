/**
 * Python that runs inside Pyodide, before the learner's code.
 *
 * Pyodide alone is not a sandbox in Node: Python can reach JavaScript, and
 * through it the learner's files. So only known-safe names are offered, and
 * code that uses anything else is not run. Refusing too much is fine, because
 * the quiz then falls back to an answer written by the model.
 */
export const GUARD = String.raw`
import ast, builtins, contextlib, importlib, io, textwrap

MODULES = {
    "abc": "ABC abstractmethod",
    "bisect": "bisect bisect_left bisect_right insort insort_left insort_right",
    "collections": "Counter OrderedDict defaultdict deque namedtuple",
    "copy": "copy deepcopy",
    "dataclasses": "dataclass field asdict astuple replace",
    "enum": "Enum IntEnum auto",
    "fractions": "Fraction",
    "functools": "cache lru_cache partial reduce wraps cmp_to_key",
    "heapq": "heapify heappop heappush heappushpop heapreplace merge nlargest nsmallest",
    "itertools": "accumulate chain combinations combinations_with_replacement count cycle dropwhile groupby islice pairwise permutations product repeat starmap takewhile zip_longest",
    "json": "dumps loads",
    "math": "ceil comb cos dist e exp factorial floor gcd hypot inf isclose isqrt lcm log log10 log2 nan perm pi pow prod sin sqrt tan trunc",
    "operator": "add and_ eq floordiv ge gt itemgetter le lt mod mul ne neg not_ or_ pow sub truediv xor",
    "re": "compile findall finditer fullmatch match search split sub IGNORECASE MULTILINE",
    "statistics": "mean median mode pstdev stdev",
    "string": "ascii_letters ascii_lowercase ascii_uppercase digits punctuation",
    "typing": "Any Callable Dict Generic Iterable Iterator List Optional Sequence Set Tuple TypeVar Union",
}
BUILTINS = """
abs all any ascii bin bool bytearray bytes callable chr classmethod complex dict divmod
enumerate filter float format frozenset hex int isinstance issubclass iter len list map max min
next object oct ord pow print property range repr reversed round set slice sorted staticmethod
str sum super tuple type zip None True False NotImplemented Ellipsis __build_class__
"""
DUNDERS = """
__init__ __str__ __repr__ __len__ __eq__ __ne__ __lt__ __le__ __gt__ __ge__ __hash__ __bool__
__add__ __radd__ __iadd__ __sub__ __rsub__ __mul__ __rmul__ __truediv__ __floordiv__ __mod__
__neg__ __abs__ __contains__ __getitem__ __setitem__ __delitem__ __iter__ __next__ __call__
__enter__ __exit__ __name__ __post_init__ __slots__ __doc__ __main__
""".split()
FRAME_PREFIXES = ("gi_", "cr_", "ag_", "tb_", "f_", "co_")


refusals = []


class Refused(Exception):
    """Remembered, because the learner's own "except" could hide it."""

    def __init__(self, reason):
        super().__init__(reason)
        refusals.append(self)


class Module:
    def __init__(self, name):
        real = importlib.import_module(name)
        self.__dict__.update({k: getattr(real, k) for k in MODULES[name].split()})

    def __getattr__(self, name):
        raise Refused(name)


def check_name(name):
    if name.startswith("__") and name not in DUNDERS:
        raise Refused(name)


def check(tree):
    names = [node for node in ast.walk(tree) if isinstance(node, ast.Name)]
    own = {node.id for node in names if isinstance(node.ctx, ast.Store)}
    own |= {node.arg for node in ast.walk(tree) if isinstance(node, ast.arg)}
    own |= {node.name for node in ast.walk(tree) if isinstance(node, (ast.FunctionDef, ast.ClassDef))}
    for node in names:
        if hasattr(builtins, node.id) and node.id not in ALLOWED and node.id not in own:
            raise Refused(node.id)

    for node in ast.walk(tree):
        if isinstance(node, ast.Attribute):
            check_name(node.attr)
            if node.attr.startswith(FRAME_PREFIXES):
                raise Refused(node.attr)
        elif isinstance(node, ast.Name):
            check_name(node.id)
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            check_name(node.name)
        elif isinstance(node, ast.MatchClass):
            for name in node.kwd_attrs:
                check_name(name)
                if name.startswith(FRAME_PREFIXES):
                    raise Refused(name)


def safe_import(name, globals=None, locals=None, fromlist=(), level=0):
    if level or name not in MODULES:
        raise Refused("import " + name)
    return Module(name)


ALLOWED = {k: getattr(builtins, k) for k in BUILTINS.split()}
ALLOWED.update({k: v for k, v in vars(builtins).items() if isinstance(v, type) and issubclass(v, Exception)})
ALLOWED["__import__"] = safe_import


class Output(io.StringIO):
    def write(self, text):
        if self.tell() + len(text) > 20000:
            raise Refused("too much output")
        return super().write(text)


def uses_sets(tree):
    """Text in a set prints in a different order on each start of Python."""
    return any(
        isinstance(node, (ast.Set, ast.SetComp)) or (isinstance(node, ast.Name) and node.id in ("set", "frozenset"))
        for node in ast.walk(tree)
    )


def run(code):
    try:
        tree = ast.parse(textwrap.dedent(code))
        check(tree)
        out = Output()
        scope = {"__name__": "__main__", "__builtins__": ALLOWED}
        with contextlib.redirect_stdout(out):
            exec(compile(tree, "<code>", "exec"), scope)
        if refusals:
            raise refusals[0]
        if " at 0x" in out.getvalue():
            raise Refused("memory address in output")
        return [True, out.getvalue(), uses_sets(tree)]
    except BaseException as error:
        return [False, type(error).__name__ + ": " + str(error)[:200], False]
`;
