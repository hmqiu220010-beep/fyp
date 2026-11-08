def map_grade(parameter, grade):
    if grade == 0:
        return "No visible concerns"
    elif grade <= 2:
        return "Mild"
    elif grade <= 4:
        return "Moderate"
    else:
        return "Severe"