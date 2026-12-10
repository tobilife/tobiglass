// import 'tobiglass/auto' 한 줄이면 문서 전체의 data-glass 요소가 유리가 된다.
import { observeGlass } from './dom/auto'

if (typeof document !== 'undefined') observeGlass(document)

export { observeGlass }
